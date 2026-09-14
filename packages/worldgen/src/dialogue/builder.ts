import type { Dialogue, DialogueChoice, DialogueNode } from "@game-cv/schema";

/** One thing the player can ask about. `lines` are shown one after another. */
export interface Topic {
  /** The choice text, e.g. "What did you work on?" */
  label: string;
  lines: string[];
}

export interface DialogueSpec {
  speaker: string;
  intro: string;
  topics: Topic[];
  farewell: string;
}

/** Short prompts shown when returning to the menu after a topic, chosen by how many are left. */
const RETURN_PROMPTS = [
  "Anything else you want to know?",
  "What else can I tell you?",
  "Ask away, there's more.",
  "Still curious about anything?",
];

/**
 * Builds a conversation that remembers what has been asked.
 *
 * The state is the set of topics already covered (a bitmask). Every topic node leads to a
 * "hub" for the new mask that lists only the topics not yet covered, with a short prompt
 * instead of repeating the intro. When everything has been covered, the NPC wraps up.
 * With at most 5 topics that is at most 32 hubs, which is tiny.
 */
export function buildDialogue(spec: DialogueSpec): Dialogue {
  const topics = spec.topics.filter((t) => t.lines.length > 0).slice(0, 5);
  const speaker = spec.speaker;
  const nodes: DialogueNode[] = [];
  const all = (1 << topics.length) - 1;

  const hubId = (mask: number) => (mask === 0 ? "intro" : `hub-${mask}`);

  const choicesFor = (mask: number): DialogueChoice[] => {
    const remaining = topics
      .map((t, i) => ({ t, i }))
      .filter(({ i }) => !(mask & (1 << i)))
      .map(({ t, i }) => ({ text: t.label, next: `t${i}-${mask}-0` }));
    return [...remaining, { text: mask === 0 ? "Just passing through." : "That's all, thanks!", next: "bye" }];
  };

  for (let mask = 0; mask <= all; mask++) {
    if (mask === all && topics.length > 0) {
      nodes.push({ id: hubId(mask), speaker, text: `That's about everything from my time here. ${spec.farewell}` });
      continue;
    }
    const text = mask === 0 ? spec.intro : RETURN_PROMPTS[popcount(mask) % RETURN_PROMPTS.length];
    nodes.push({ id: hubId(mask), speaker, text, choices: choicesFor(mask) });

    // Topic nodes reachable from this hub.
    topics.forEach((topic, i) => {
      if (mask & (1 << i)) return;
      topic.lines.forEach((line, k) => {
        const last = k === topic.lines.length - 1;
        nodes.push({
          id: `t${i}-${mask}-${k}`,
          speaker,
          text: line,
          next: last ? hubId(mask | (1 << i)) : `t${i}-${mask}-${k + 1}`,
        });
      });
    });
  }

  nodes.push({ id: "bye", speaker, text: spec.farewell });
  return { start: "intro", nodes };
}

/** Recovers a spec from the simple "intro with choices, topics that jump back to intro" shape the modules emit. */
export function specFromSimpleDialogue(dialogue: Dialogue, speaker: string): DialogueSpec | undefined {
  const intro = dialogue.nodes.find((n) => n.id === dialogue.start);
  if (!intro?.choices) return undefined;
  const byId = new Map(dialogue.nodes.map((n) => [n.id, n]));
  const topics: Topic[] = [];
  let farewell = "Good luck out there!";
  for (const choice of intro.choices) {
    const lines: string[] = [];
    let node = byId.get(choice.next);
    while (node && node.id !== dialogue.start && lines.length < 6) {
      lines.push(node.text);
      if (!node.next) break;
      node = byId.get(node.next);
    }
    if (choice.next === "bye" || (lines.length === 1 && !byId.get(choice.next)?.next)) {
      farewell = lines[0] ?? farewell;
      continue;
    }
    topics.push({ label: choice.text, lines });
  }
  return { speaker, intro: intro.text, topics, farewell };
}

function popcount(n: number): number {
  let c = 0;
  while (n) {
    c += n & 1;
    n >>= 1;
  }
  return c;
}
