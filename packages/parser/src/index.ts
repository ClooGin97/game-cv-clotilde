import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { CV } from "@game-cv/schema";
import { toCv } from "./convert.ts";
import { RawCvSchema } from "./schema.ts";

export const PARSER_VERSION = "sonnet-structured@0.1.0";
const MODEL = "claude-sonnet-5";

export interface ParseOptions {
  /** Original file name. Used to pick PDF vs text handling and recorded in cv.meta.sourceFile. */
  sourceFile?: string;
  client?: Anthropic;
}

const SYSTEM = `You extract the contents of a CV / resume into a fixed JSON structure.

Rules:
- Copy facts as written. Never invent, guess or embellish. If a value is not in the document, use null (or an empty list).
- Dates: keep the precision the document gives ("2019", "2019-06", "2019-06-15"). Use "present" for ongoing roles.
- Keep every bullet point, lightly cleaned (strip bullet characters, join wrapped lines). Do not summarise or drop bullets.
- Split "Company — Title — Dates" style headers into their fields. One entry per role; if someone had two titles at one company, that is two experience entries.
- Skills: preserve the document's own grouping (e.g. "Languages", "Tools"). If ungrouped, one group called "Skills".
- Standards proposals, papers, patents and preprints are publications. Committee membership, chairing, reviewing and open-source maintainership are volunteering. Conference talks and keynotes are talks, never awards.
- Anything that fits no section (e.g. "Interests", "References") goes into unclassified with its heading and text.

This CV becomes a small top-down game: every entry is an NPC, a past version of the person standing in the
place and time of that entry ("<FirstName> from Google", "<FirstName> at CppCon 2025"). For EVERY entry
(including each skills group) also write its "dialogue":
- First person, present tense, as if it is still that time ("I'm working on...", "I'm studying...").
- Every factual claim (dates, titles, numbers, names, technologies, achievements) must come from the CV. Do
  not add facts about the person that are not there. Bracketed placeholders like "[title]" are missing data:
  never say them, talk around them.
- intro: 2–3 sentences greeting the player and setting the scene. topics: at least 3 and up to 5 distinct
  questions the player can ask, each answered in 2–3 lines (never a bare restatement of the title); cover different aspects (what the work was, a highlight, the tools,
  what it was like, how it connects to another entry). farewell: one short line.
- Personality is welcome: warmth, a little humour, specific texture from the bullet points. Vary rhythm and
  phrasing between NPCs so they don't all sound alike. Don't repeat the intro's content in the topics.
- Keep lines short; they are read in a small dialogue box.`;

/**
 * Parse a CV (PDF, HTML, Markdown or plain text) into cv.json.
 */
export async function parseCv(bytes: Uint8Array, options: ParseOptions = {}): Promise<CV> {
  const client = options.client ?? new Anthropic();
  const content = toContentBlock(bytes, options.sourceFile);

  // A forced, non-strict tool call. (Strict structured output compiles the schema into a
  // grammar, and this schema is too big for that: the API rejects it as "compiled grammar too large".)
  // We validate the result with zod ourselves instead.
  const response = await client.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    system: SYSTEM,
    thinking: { type: "disabled" }, // forced tool choice is incompatible with thinking
    tools: [emitCvTool],
    tool_choice: { type: "tool", name: emitCvTool.name },
    messages: [
      {
        role: "user",
        content: [content, { type: "text", text: "Extract this CV by calling emit_cv." }],
      },
    ],
  }).finalMessage();

  if (response.stop_reason === "refusal") {
    throw new Error(`Model refused to parse the document: ${response.stop_details?.explanation ?? "no explanation"}`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Model output was cut off (max_tokens). The document may be too long.");
  }
  const call = response.content.find((b) => b.type === "tool_use");
  if (!call) throw new Error("Model did not call emit_cv.");
  const parsed = RawCvSchema.safeParse(call.input);
  if (!parsed.success) {
    throw new Error(`Model output did not match the CV schema:\n${parsed.error.message}`);
  }

  return toCv(parsed.data, { sourceFile: options.sourceFile, parser: `${PARSER_VERSION}/${MODEL}` });
}

const inputSchema = z.toJSONSchema(RawCvSchema) as Record<string, unknown>;
delete inputSchema.$schema;

const emitCvTool: Anthropic.Tool = {
  name: "emit_cv",
  description: "Record the structured contents of the CV. Call exactly once with every section filled in.",
  input_schema: inputSchema as Anthropic.Tool.InputSchema,
};

type UserContent = Anthropic.MessageParam["content"] extends string | Array<infer B> ? B : never;

function toContentBlock(bytes: Uint8Array, sourceFile?: string): UserContent {
  const isPdf =
    sourceFile?.toLowerCase().endsWith(".pdf") ||
    (bytes.length > 4 && String.fromCharCode(...bytes.subarray(0, 4)) === "%PDF");

  if (isPdf) {
    return {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: toBase64(bytes) },
    };
  }

  let text = new TextDecoder().decode(bytes);
  if (sourceFile?.toLowerCase().match(/\.html?$/) || /^\s*<(!doctype|html)/i.test(text)) {
    text = htmlToText(text);
  }
  return { type: "text", text: `<cv>\n${text}\n</cv>` };
}

/** Runtime-agnostic base64 (no Buffer), so this also runs in serverless runtimes. */
function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Good-enough HTML to text: drop scripts/styles, turn block tags into newlines, strip the rest. */
function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, text: string) =>
      href.startsWith("#") ? text : `${text.trim()} (${href})`,
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|header|footer)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
