#!/usr/bin/env node
/**
 * The demo server. Routes:
 *   GET  /                    landing page with the upload form (public/index.html)
 *   POST /api/parse           raw CV bytes (+ x-filename header) -> { id, play: "/play?world=..." }
 *   GET  /play                the built game (packages/game/dist/index.html)
 *   GET  /worlds/<id>.json    generated worlds
 *   GET  /*                   static files from packages/game/dist (assets, sample worlds)
 * Run from the repo root after `npm run build -w @game-cv/game`.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { extname, join, normalize } from "node:path";
import { parseCv } from "@game-cv/parser";
import { enrichWorldDialogue, fileCache, generateWorld } from "@game-cv/worldgen";

try {
  process.loadEnvFile(".env");
} catch {
  // rely on the environment
}

const PORT = Number(process.env.PORT ?? 8787);
const GAME_DIST = "packages/game/dist";
const WORLDS_DIR = "data/worlds";
const LANDING = "packages/web/public/index.html";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".md": "text/plain; charset=utf-8",
};

await mkdir(WORLDS_DIR, { recursive: true });

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (req.method === "POST" && url.pathname === "/api/parse") return await handleParse(req, res);
    if (url.pathname === "/") return await sendFile(res, LANDING);
    if (url.pathname === "/play") return await sendFile(res, join(GAME_DIST, "index.html"));
    if (url.pathname.startsWith("/worlds/")) return await sendFile(res, join(WORLDS_DIR, safe(url.pathname.slice("/worlds/".length))));
    return await sendFile(res, join(GAME_DIST, safe(url.pathname)));
  } catch (err) {
    console.error(err);
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: (err as Error).message }));
  }
}).listen(PORT, () => console.log(`game-cv demo on http://localhost:${PORT}`));

async function handleParse(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const bytes = new Uint8Array(Buffer.concat(chunks));
  const sourceFile = String(req.headers["x-filename"] ?? "resume.pdf");
  console.log(`parsing ${sourceFile} (${bytes.length} bytes)`);

  const cv = await withRetry(() => parseCv(bytes, { sourceFile }), 2);
  const world = await enrichWorldDialogue(generateWorld(cv), cv, { cache: fileCache(join(WORLDS_DIR, "dialogue-cache.json")), log: console.log });

  const id = randomBytes(6).toString("hex");
  await writeFile(join(WORLDS_DIR, `${id}.json`), JSON.stringify(world));
  await writeFile(join(WORLDS_DIR, `${id}.cv.json`), JSON.stringify(cv, null, 2));
  console.log(`world ${id}: ${world.npcs.length} NPCs for ${cv.meta.name}`);

  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ id, name: cv.meta.name, npcs: world.npcs.length, play: `/play?world=/worlds/${id}.json` }));
}

/** The API occasionally drops a long streaming response ("terminated"); one retry is cheap insurance. */
async function withRetry<T>(fn: () => Promise<T>, attempts: number): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      console.warn(`attempt ${i + 1} failed: ${(err as Error).message}`);
    }
  }
  throw lastError;
}

function safe(p: string): string {
  return normalize(p).replace(/^(\.\.[/\\])+/, "");
}

async function sendFile(res: ServerResponse, path: string): Promise<void> {
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
  }
}
