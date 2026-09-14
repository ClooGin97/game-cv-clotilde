/**
 * Rewrites every NPC's dialogue so that it progresses instead of looping, and (when an
 * Anthropic API key is available) asks Claude Sonnet to write richer, more varied topic
 * content grounded strictly in that NPC's CV entry.
 *
 * Results are cached in samples/dialogue-cache.json keyed by a hash of the entry, so
 * regenerating a world is free and deterministic once the cache is committed.
 */
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { CV, NPC, NpcDialogue, World } from "@game-cv/schema";
import { buildDialogue, specFromSimpleDialogue, type DialogueSpec } from "./builder.ts";

const MODEL = "claude-sonnet-5";
const PROMPT_VERSION = 2;
const MIN_TOPICS = 3;

const DialogueOut = z.object({
  intro: z.string().describe("2–3 sentences. Greets the player and sets the scene, in character."),
  topics: z
    .array(
      z.object({
        label: z.string().describe("What the player asks, as a short question. 3–7 words."),
        lines: z.array(z.string()).describe("An array of 1–3 replies shown one after another. Each 1–3 sentences."),
      }),
    )
    .describe("3 to 5 distinct topics. Every fact must come from the entry."),
  farewell: z.string().describe("One short line when the player leaves."),
});
type DialogueOut = z.infer<typeof DialogueOut>;

const SYSTEM = `You write dialogue for an NPC in a small top-down game about someone's career. The NPC is a past
version of the person, standing in the place and time of one CV entry, speaking in first person and
present tense as if it is still that time ("I'm working on...", "I'm studying...").

Hard rules:
- Every factual claim (dates, titles, numbers, names, technologies, achievements) must come from the
  provided entry. Do not add facts about the person that are not there. Do not guess what they did.
- Bracketed placeholders like "[title]" are missing data: never say them; talk around them.
- Personality is welcome: warmth, a little humour, specific texture about the work described. Vary
  sentence rhythm. Do not repeat the intro's content in the topics.
- Each topic covers a different aspect (what the work was, a highlight, the tools, what it was like,
  what came next). One topic may point the player to another NPC named in the "other NPCs" list.
- Keep it tight: this is read in a small dialogue box.`;

const tool: Anthropic.Tool = {
  name: "emit_dialogue",
  description: "Record the NPC's dialogue.",
  input_schema: (() => {
    const s = z.toJSONSchema(DialogueOut) as Record<string, unknown>;
    delete s.$schema;
    return s as Anthropic.Tool.InputSchema;
  })(),
};

export interface DialogueCache {
  [key: string]: DialogueOut;
}

/** Where cached model output lives. Node callers pass a file-backed store; serverless callers may pass none. */
export interface CacheStore {
  load(): Promise<DialogueCache>;
  save(cache: DialogueCache): Promise<void>;
}

export interface EnrichOptions {
  cache?: CacheStore;
  /** Set false to skip the model (template text only). Defaults to true when a client or key is available. */
  useLlm?: boolean;
  /** A preconfigured client, for runtimes that don't read the environment (e.g. a Worker). */
  client?: Anthropic;
  log?: (msg: string) => void;
}

export async function enrichWorldDialogue(world: World, cv: CV, options: EnrichOptions = {}): Promise<World> {
  const log = options.log ?? (() => {});
  const cache = options.cache ? await options.cache.load() : {};
  const envKey = typeof process !== "undefined" && Boolean(process.env?.ANTHROPIC_API_KEY);
  const useLlm = options.useLlm ?? Boolean(options.client || envKey);
  const client = useLlm ? options.client ?? new Anthropic() : undefined;
  const otherNpcs = world.npcs.map((n) => n.name);

  let cacheDirty = false;
  const npcs = await Promise.all(
    world.npcs.map(async (npc): Promise<NPC> => {
      const entry = findEntry(cv, npc);
      const templateSpec = specFromSimpleDialogue(npc.dialogue, npc.name);
      let spec: DialogueSpec | undefined = templateSpec;

      // Best case: the parser's model already wrote this entry's dialogue with the whole CV in view.
      // In one big extraction call it tends to be thin, so anything under 3 topics gets topped up
      // by a dedicated per-NPC call when a key is available.
      const written = (entry as { dialogue?: NpcDialogue } | undefined)?.dialogue;
      if (written && written.topics.length) {
        spec = { speaker: npc.name, ...written };
        if (written.topics.length >= MIN_TOPICS || !client) {
          return { ...npc, dialogue: buildDialogue(spec) };
        }
      }

      if (client && entry) {
        const key = hashKey(npc, entry);
        let out = cache[key];
        if (!out) {
          try {
            out = await writeWithModel(client, npc, entry, cv, otherNpcs);
            cache[key] = out;
            cacheDirty = true;
            log(`wrote dialogue for ${npc.name}`);
          } catch (err) {
            log(`model failed for ${npc.name}: ${(err as Error).message}; using template`);
          }
        }
        if (out) spec = { speaker: npc.name, intro: out.intro, topics: out.topics, farewell: out.farewell };
      }

      return spec ? { ...npc, dialogue: buildDialogue(spec) } : npc;
    }),
  );

  if (cacheDirty && options.cache) await options.cache.save(cache);
  return { ...world, npcs };
}

async function writeWithModel(client: Anthropic, npc: NPC, entry: unknown, cv: CV, otherNpcs: string[]): Promise<DialogueOut> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    thinking: { type: "disabled" },
    tools: [tool],
    tool_choice: { type: "tool", name: tool.name },
    messages: [
      {
        role: "user",
        content: [
          `NPC name: ${npc.name}`,
          `Section: ${npc.source.section}`,
          `Person: ${cv.meta.name}${cv.meta.headline ? `, ${cv.meta.headline}` : ""}`,
          `Other NPCs in the game: ${otherNpcs.filter((n) => n !== npc.name).join("; ") || "none"}`,
          `Entry (the only source of facts):\n${JSON.stringify(entry, null, 2)}`,
        ].join("\n\n"),
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("model refused");
  const call = response.content.find((b) => b.type === "tool_use");
  if (!call) throw new Error("no tool call");
  return DialogueOut.parse(normalizeLines(call.input));
}

/** The model occasionally returns a topic's lines as one string; wrap it so validation passes. */
function normalizeLines(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const o = input as { topics?: unknown };
  if (!Array.isArray(o.topics)) return input;
  return {
    ...o,
    topics: o.topics.map((t) =>
      t && typeof t === "object" && typeof (t as { lines?: unknown }).lines === "string"
        ? { ...(t as object), lines: [(t as { lines: string }).lines] }
        : t,
    ),
  };
}

function findEntry(cv: CV, npc: NPC): unknown {
  const section = cv[npc.source.section as keyof CV];
  if (!Array.isArray(section)) return undefined;
  return (section as { id: string }[]).find((e) => e.id === npc.source.entryId);
}

function hashKey(npc: NPC, entry: unknown): string {
  // FNV-1a over the JSON; only needs to be stable, not cryptographic.
  const text = JSON.stringify({ v: PROMPT_VERSION, model: MODEL, name: npc.name, entry });
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0") + text.length.toString(16);
}
