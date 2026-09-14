#!/usr/bin/env node
/**
 * game-cv build <resume.pdf> [--out dist/]
 *
 * Runs parser -> worldgen -> copies the built game into an output directory
 * alongside world.json, ready to upload anywhere static.
 */
import { readFile, writeFile } from "node:fs/promises";
import { parseCv } from "@game-cv/parser";
import { generateWorld } from "@game-cv/worldgen";

const [, , command, input] = process.argv;

if (command !== "build" || !input) {
  console.error("usage: game-cv build <resume.pdf>");
  process.exit(2);
}

const pdf = await readFile(input);
const cv = await parseCv(new Uint8Array(pdf), { sourceFile: input });
await writeFile("cv.json", JSON.stringify(cv, null, 2));
const world = generateWorld(cv);
await writeFile("world.json", JSON.stringify(world, null, 2));
console.log("wrote cv.json and world.json");
