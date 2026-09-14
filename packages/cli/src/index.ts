#!/usr/bin/env node
/**
 * game-cv build <resume.pdf> [--out dist/]
 *
 * Runs parser -> worldgen -> copies the built game into an output directory
 * alongside world.json, ready to upload anywhere static.
 */
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCv } from "@game-cv/parser";
import { generateWorld } from "@game-cv/worldgen";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function usage(message?: string): never {
  if (message) console.error(`game-cv: ${message}`);
  console.error("usage: game-cv build <resume.pdf> [--out dist/]");
  process.exit(2);
}

const args = process.argv.slice(2);
let command: string | undefined;
let input: string | undefined;
let out = "dist";

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--out") {
    const value = args[++i];
    if (!value) usage("--out needs a directory");
    out = value;
  } else if (!command) {
    command = arg;
  } else if (!input) {
    input = arg;
  } else {
    usage(`unexpected argument ${arg}`);
  }
}

if (command !== "build" || !input) usage();
if (!existsSync(input)) usage(`no such file: ${input}`);

const gameBuild = join(repoRoot, "packages/game/dist");
if (!existsSync(gameBuild)) {
  console.error(`game-cv: no game build at ${gameBuild}`);
  console.error("build the game first: npm run build -w @game-cv/game");
  process.exit(1);
}

const outDir = resolve(out);
await mkdir(outDir, { recursive: true });

const pdf = await readFile(input);
const cv = await parseCv(new Uint8Array(pdf), { sourceFile: input });
await writeFile(join(outDir, "cv.json"), JSON.stringify(cv, null, 2));

const world = generateWorld(cv);
await writeFile(join(outDir, "world.json"), JSON.stringify(world, null, 2));

await cp(gameBuild, outDir, { recursive: true });
// Not <out>/assets: bundlers put their own output there. The pack is self-relative,
// so the engine only needs the one URL, art/asset-pack.json.
await cp(join(repoRoot, "assets"), join(outDir, "art"), { recursive: true });

console.log(`game-cv: wrote ${outDir}`);
