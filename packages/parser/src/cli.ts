#!/usr/bin/env node
/**
 * parse-cv <resume.pdf|.html|.md|.txt> [out.json]
 * Writes cv.json to the second argument, or stdout if omitted.
 */
import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { parseCv } from "./index.ts";

// Load ANTHROPIC_API_KEY from a repo-root .env if present; a real env var still wins.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file; rely on the environment
}

const [, , input, output] = process.argv;
if (!input) {
  console.error("usage: parse-cv <resume.pdf|.html|.md|.txt> [out.json]");
  process.exit(2);
}

const bytes = await readFile(input);
const cv = await parseCv(new Uint8Array(bytes), { sourceFile: basename(input) });
const json = JSON.stringify(cv, null, 2) + "\n";
if (output) {
  await writeFile(output, json);
  console.error(`wrote ${output}`);
} else {
  process.stdout.write(json);
}
