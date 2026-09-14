#!/usr/bin/env node
/** gen-world <cv.json> [world.json]  — writes world.json to the second arg or stdout. */
import { readFile, writeFile } from "node:fs/promises";
import { generateWorld } from "./index.ts";

const [, , input, output] = process.argv;
if (!input) {
  console.error("usage: gen-world <cv.json> [world.json]");
  process.exit(2);
}
const world = generateWorld(JSON.parse(await readFile(input, "utf8")));
const json = JSON.stringify(world, null, 2) + "\n";
if (output) {
  await writeFile(output, json);
  console.error(`wrote ${output}`);
} else {
  process.stdout.write(json);
}
