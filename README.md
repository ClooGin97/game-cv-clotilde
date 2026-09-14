# game-cv

Turn a CV into a 2D top-down game. Visitors to your personal site walk around a little world and
talk to versions of you — *Daisy from college* tells them your major and GPA, *Daisy from Google*
tells them what you built there and when. Works for anyone's resume, not just ours.

**Try it:** https://neighborhood-vessels-lender-amendments.trycloudflare.com (a Cloudflare quick tunnel to
Daisy's laptop running `npm run web`; the URL changes each time the tunnel restarts).

## How it works

```
resume.pdf  ──▶  cv.json  ──▶  world.json  ──▶  playable game in the browser
           parser       worldgen          game
```

Two documents flow through the pipeline, and they are the contracts that let four people work
in parallel from minute one:

- **`cv.json`** — a uniform, source-agnostic CV. Type: [`CV`](packages/schema/src/cv.ts).
- **`world.json`** — a tile map, NPCs and dialogue. Type: [`World`](packages/schema/src/world.ts).

Hand-written examples of both are in [`fixtures/`](fixtures/). Each downstream stage builds against
the fixture until the upstream stage is real.

## The four roles

| # | Role | Package | Input → Output | Start here |
|---|---|---|---|---|
| 1 | **Parser** (Daisy) — done | [`packages/parser`](packages/parser) | PDF/HTML → `cv.json` | [README](packages/parser/README.md) |
| 2 | **World Builder** | [`packages/worldgen`](packages/worldgen) | `cv.json` → `world.json` | [README](packages/worldgen/README.md) |
| 3 | **Game Engine** (Daisy) | [`packages/game`](packages/game) | `world.json` → browser game | [README](packages/game/README.md) |
| 4 | **Import Web App** | `packages/web` (to create) | upload a CV → hosted game | see below |
| 5 | **Pipeline, Art & Demo** | [`packages/cli`](packages/cli), `assets/`, deploy | everything → live demo | [README](packages/cli/README.md) |

**Import Web App**: a page where anyone uploads a resume (PDF or HTML), the server runs
`parseCv` then `generateWorld`, and they get a URL of their playable world (the game package
accepts `?world=<url>` or `window.GAME_CV_WORLD`). Needs an `ANTHROPIC_API_KEY` server-side; never
ship it to the browser.

Each README has the role's inputs, outputs, a suggested plan, stretch goals, and a
"definition of done for the demo".

### Who talks to whom

- **Parser ↔ World Builder** share `cv.json`. If the parser can't reliably extract a field, tell
  the World Builder so the module degrades gracefully instead of showing "undefined".
- **World Builder ↔ Game Engine** share `world.json`. Sprite keys and tile ids are the sharp edge;
  agree on the list early and write it down in `assets/`.
- **Pipeline/Art ↔ everyone**: owns the asset keys, the deploy, and the end-to-end CLI. Check in
  every hour or two: "does it still build end to end?"

### Rough timeline

| When | Milestone |
|---|---|
| Hour 1 | Everyone has read their README and the schema. Art person has picked a tileset. Engine renders the sample world as coloured rectangles. |
| Hour 3 | Engine: walk + collide + talk to sample NPCs. Worldgen: `experience` module + layout produce a world from the sample CV. Parser: text extraction + first LLM pass on a real PDF. |
| Hour 5 | End-to-end on one real resume via the CLI. Real tileset in the engine. Deployed URL exists. |
| After that | Polish, more modules, more resumes, the demo page, the pitch. |

## Getting started

```bash
npm install
npm run typecheck     # type-checks every package and the fixtures
npm run fixtures      # regenerates fixtures/*.json from fixtures/*.ts
npm run parse -- resume.pdf cv.json                   # needs ANTHROPIC_API_KEY in .env
npm run world -- cv.json packages/game/public/my.json # cv.json -> world.json
npm run game                                          # then open http://localhost:5173/?world=/my.json
npm run web                                           # the whole thing: upload page + API on http://localhost:8787
```

Node 20+ (we use Node's built-in TypeScript type-stripping for scripts, so no build step for the
shared packages). Each package's README says how to set up anything extra it needs.

## Conventions

- **Branches:** one per person or feature; PRs into `main`. Keep `main` building — the deploy
  runs from it.
- **Schema changes:** change the type and the fixture in the same commit, and tell the person on
  the other side of that contract before you push. Prefer adding optional fields over renaming.
- **Never invent CV data.** If the parser can't find it, it's absent. NPCs only say true things.
