/**
 * Writes the TypeScript fixtures out as JSON so non-TS consumers (and humans) can use them.
 * Run with `npm run fixtures` from the repo root.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sampleCv } from "./sample-cv.ts";
import { sampleWorld } from "./sample-world.ts";

const here = dirname(fileURLToPath(import.meta.url));

for (const [file, data] of [
  ["sample-cv.json", sampleCv],
  ["sample-world.json", sampleWorld],
] as const) {
  writeFileSync(join(here, file), JSON.stringify(data, null, 2) + "\n");
  console.log(`wrote fixtures/${file}`);
}
