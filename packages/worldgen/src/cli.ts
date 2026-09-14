#!/usr/bin/env node
/**
 * gen-world <cv.json> [world.json] [--no-llm]
 * Writes world.json to the second arg or stdout. With ANTHROPIC_API_KEY set (or in .env),
 * NPC dialogue is written by Claude Sonnet and cached in samples/dialogue-cache.json.
 */
import { readFile, writeFile } from "node:fs/promises";
import { enrichWorldDialogue } from "./dialogue/enrich.ts";
import { generateWorld } from "./index.ts";

try {
  process.loadEnvFile(".env");
} catch {
  // no .env; rely on the environment
}

const args = process.argv.slice(2);
const useLlm = !args.includes("--no-llm");
const [input, output] = args.filter((a) => !a.startsWith("--"));
if (!input) {
  console.error("usage: gen-world <cv.json> [world.json] [--no-llm]");
  process.exit(2);
}
const cv = JSON.parse(await readFile(input, "utf8"));
const world = await enrichWorldDialogue(generateWorld(cv), cv, { useLlm: useLlm && Boolean(process.env.ANTHROPIC_API_KEY), log: (m) => console.error(m) });
const json = JSON.stringify(world, null, 2) + "\n";
if (output) {
  await writeFile(output, json);
  console.error(`wrote ${output}`);
} else {
  process.stdout.write(json);
}
