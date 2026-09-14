import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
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
- Anything that fits no section (e.g. "Interests", "References") goes into unclassified with its heading and text.`;

/**
 * Parse a CV (PDF, HTML, Markdown or plain text) into cv.json.
 */
export async function parseCv(bytes: Uint8Array, options: ParseOptions = {}): Promise<CV> {
  const client = options.client ?? new Anthropic();
  const content = toContentBlock(bytes, options.sourceFile);

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [content, { type: "text", text: "Extract this CV into the required structure." }],
      },
    ],
    output_config: { format: zodOutputFormat(RawCvSchema) },
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Model refused to parse the document: ${response.stop_details?.explanation ?? "no explanation"}`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Model output was cut off (max_tokens). The document may be too long.");
  }
  if (!response.parsed_output) {
    throw new Error("Model output did not match the CV schema.");
  }

  return toCv(response.parsed_output, { sourceFile: options.sourceFile, parser: `${PARSER_VERSION}/${MODEL}` });
}

type UserContent = Anthropic.MessageParam["content"] extends string | Array<infer B> ? B : never;

function toContentBlock(bytes: Uint8Array, sourceFile?: string): UserContent {
  const isPdf =
    sourceFile?.toLowerCase().endsWith(".pdf") ||
    (bytes.length > 4 && String.fromCharCode(...bytes.subarray(0, 4)) === "%PDF");

  if (isPdf) {
    return {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: Buffer.from(bytes).toString("base64") },
    };
  }

  let text = new TextDecoder().decode(bytes);
  if (sourceFile?.toLowerCase().match(/\.html?$/) || /^\s*<(!doctype|html)/i.test(text)) {
    text = htmlToText(text);
  }
  return { type: "text", text: `<cv>\n${text}\n</cv>` };
}

/** Good-enough HTML to text: drop scripts/styles, turn block tags into newlines, strip the rest. */
function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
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
