# game-cv

Turn a CV into a 2D top-down game. Visitors to your personal site walk around a little world and
talk to versions of you — *Daisy from college* tells them your major and GPA, *Daisy from Google*
tells them what you built there and when. Works for anyone's resume, not just ours.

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
| 1 | **Parser** | [`packages/parser`](packages/parser) | PDF → `cv.json` | [README](packages/parser/README.md) |
| 2 | **World Builder** | [`packages/worldgen`](packages/worldgen) | `cv.json` → `world.json` | [README](packages/worldgen/README.md) |
| 3 | **Game Engine** | [`packages/game`](packages/game) | `world.json` → browser game | [README](packages/game/README.md) |
| 4 | **Pipeline, Art & Demo** | [`packages/cli`](packages/cli), `assets/`, deploy | everything → live demo | [README](packages/cli/README.md) |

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
```

Node 20+ (we use Node's built-in TypeScript type-stripping for scripts, so no build step for the
shared packages). Each package's README says how to set up anything extra it needs.

## Art

Tiles and sprites live in [`assets/`](assets/) — Kenney's
[Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon), CC0. `world.json` refers to them by key,
never by path; [`assets/README.md`](assets/README.md) is the legend of tile ids and sprite keys,
and [`assets/asset-pack.json`](assets/asset-pack.json) is the same thing for the engine to load.

## Sample resumes

[`samples/`](samples/) has four invented resumes in four layouts for the parser to chew on —
single-column, two-column, academic, and a functional career-changer CV.
[`samples/README.md`](samples/README.md) says what each one is designed to break.

## Conventions

- **Branches:** one per person or feature; PRs into `main`. Keep `main` building — the deploy
  runs from it.
- **Schema changes:** change the type and the fixture in the same commit, and tell the person on
  the other side of that contract before you push. Prefer adding optional fields over renaming.
- **Never invent CV data.** If the parser can't find it, it's absent. NPCs only say true things.
