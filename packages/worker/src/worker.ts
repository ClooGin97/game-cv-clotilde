/**
 * Cloudflare Worker for the public demo.
 *
 *   POST /api/parse   raw CV bytes (+ x-filename header) -> { name, npcs, world }
 *   everything else   static assets from ./public (landing page at /, the game at /play/)
 *
 * The generated world is returned inline; the landing page stores it in localStorage and
 * opens /play/?world=local, so no server-side storage is needed.
 */
import Anthropic from "@anthropic-ai/sdk";
import { parseCv } from "@game-cv/parser";
import { enrichWorldDialogue, generateWorld } from "@game-cv/worldgen";

interface Env {
  ANTHROPIC_API_KEY: string;
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/parse") {
      if (request.method !== "POST") return json({ error: "POST a CV" }, 405);
      try {
        return await handleParse(request, env);
      } catch (err) {
        console.error(err);
        return json({ error: (err as Error).message }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

async function handleParse(request: Request, env: Env): Promise<Response> {
  if (!env.ANTHROPIC_API_KEY) return json({ error: "ANTHROPIC_API_KEY secret is not set" }, 500);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length === 0) return json({ error: "empty upload" }, 400);
  if (bytes.length > 20 * 1024 * 1024) return json({ error: "file too large (20 MB max)" }, 413);
  const sourceFile = request.headers.get("x-filename") ?? "resume.pdf";

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const cv = await withRetry(() => parseCv(bytes, { sourceFile, client }), 2);
  const world = await enrichWorldDialogue(generateWorld(cv), cv, { client, log: console.log });

  return json({ name: cv.meta.name, npcs: world.npcs.length, world });
}

/** The API occasionally drops a long streaming response; one retry is cheap insurance. */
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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}
