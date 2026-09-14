/**
 * Assembles ./public for the Worker: the landing page at /, the game (built with base /play/)
 * at /play/. Run from packages/worker (npm scripts do).
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const game = join(here, "..", "game");
const out = join(here, "public");

execSync("npx vite build --base=/play/", { cwd: game, stdio: "inherit" });

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "play"), { recursive: true });
cpSync(join(game, "dist"), join(out, "play"), { recursive: true });
cpSync(join(here, "landing.html"), join(out, "index.html"));
cpSync(join(here, "qr.png"), join(out, "qr.png"));
console.log("wrote packages/worker/public (index.html + play/)");
