# @game-cv/worldgen — Role 2: **World Builder**

**Input:** `cv.json`. **Output:** `world.json` (see `World` in `@game-cv/schema`).

You turn a resume into a place. Develop against
[`fixtures/sample-cv.json`](../../fixtures/sample-cv.json) and aim to reproduce something like
[`fixtures/sample-world.json`](../../fixtures/sample-world.json) — that fixture is what the
Game Engine person is building against, so if yours looks like it, integration is free.

## The module idea

Each CV section (`education`, `experience`, `projects`, `skills`, …) has an **NPC module** in
[`src/modules/`](src/modules/) that knows how to turn entries of that section into NPCs with
dialogue. [`education.ts`](src/modules/education.ts) is a worked example; copy it for the others.
Modules never choose positions — a separate layout step places NPCs inside their section's area.
That separation means "what does Daisy from Google say" and "where does the office park go" can
be worked on independently.

## Theme: a train journey

Each section's area is a train stop with its own scenery — education could be a **beach**,
experience a **mountain town**, projects a **capital city**, and so on. This is purely a choice
of `Area.theme` and `Area.label` per stop (e.g. `theme: "beach"` instead of `theme: "campus"`);
nothing in the schema changes. Connect the stops with rail-styled paths (a track tile in the
`decoration` layer works fine) instead of generic roads. The player still free-walks between
stops like any other area — no new transition mechanic, no ordering field required — so this
ships without touching `@game-cv/schema` or `@game-cv/game`.

## Suggested plan

1. `experience` module (the most important one — one NPC per job, "Daisy from Google").
2. Layout: one rectangular area (train stop) per non-empty section, joined by rail-styled paths,
   NPCs spread inside their area with a bit of space around each. Collision = borders + decorations.
3. `projects`, `skills` (maybe a single "librarian" NPC or a bookshelf interactable per skill group),
   `awards` (a trophy case interactable?).
4. `generateWorld(cv)` wiring it all together, plus a CLI: `gen-world cv.json > world.json`.
5. Deterministic: the same CV must always produce the same world (use the seeded `random` in context).

## Stretch

- LLM-written dialogue: same module interface, but ask Claude to write the lines from the entry.
- Theme per stop that the Art person's tileset understands (`beach`, `mountain`, `capital-city`, `park`).
- An actual train-ride transition between stops (arrive/depart cutscene) — would need an ordered
  stop sequence in `world.json` and engine support; skipped for the demo in favour of free walking.
- NPC "quests": talk to all the jobs in order to unlock the summary NPC.

## Definition of done for the demo

`generateWorld(sampleCv)` and the real parsed CVs each produce a world the game renders with
every NPC reachable and every dialogue readable.
