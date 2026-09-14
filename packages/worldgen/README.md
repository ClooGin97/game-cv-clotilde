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

## Suggested plan

1. `experience` module (the most important one — one NPC per job, "Daisy from Google").
2. Layout: one rectangular area per non-empty section, joined by paths, NPCs spread inside
   their area with a bit of space around each. Collision = borders + decorations.
3. `projects`, `skills` (maybe a single "librarian" NPC or a bookshelf interactable per skill group),
   `awards` (a trophy case interactable?).
4. `generateWorld(cv)` wiring it all together, plus a CLI: `gen-world cv.json > world.json`.
5. Deterministic: the same CV must always produce the same world (use the seeded `random` in context).

## Stretch

- LLM-written dialogue: same module interface, but ask Claude to write the lines from the entry.
- Theme per area that the Art person's tileset understands (`campus`, `office`, `lab`, `park`).
- NPC "quests": talk to all the jobs in order to unlock the summary NPC.

## Definition of done for the demo

`generateWorld(sampleCv)` and the real parsed CVs each produce a world the game renders with
every NPC reachable and every dialogue readable.
