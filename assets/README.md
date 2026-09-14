# assets — the keys `world.json` refers to

`world.json` never contains file paths, only **keys** into this folder. This file lists the keys
`@game-cv/worldgen` emits today, so the Art role knows what to draw and the Game Engine role knows
what to expect. Owned by the Pipeline/Art role; kept in sync by the World Builder.

Generated worlds currently set `map.tileset: "placeholder"` and `map.tileSize: 32`.

## Sprite keys

| Key | Who it is | Emitted by |
|---|---|---|
| `player` | the visitor walking around | every world |
| `student` | the CV owner at a school | education stop |
| `engineer` | the CV owner at a job | experience stop |
| `builder` | the CV owner at a project | projects stop |
| `librarian` | the CV owner talking about a skill group | skills stop |
| `champion` | the CV owner with an award | awards stop |

All six are the same person at different points in their life, so one character sheet with
different outfits reads better than six unrelated characters.

## Tile ids

Ids are stable: a theme always gets the same id, whether or not the CV has the other sections.

Ids 0-5 keep the meanings the engine's placeholder palette already gives them, so worldgen reuses
those and only adds new ids for the per-theme stops.

| Id | Meaning | Walkable |
|---|---|---|
| 0 | empty (decoration layer default) | — |
| 2 | rail, connecting the stops (the engine's dirt path) | yes |
| 3 | outside the line — the map border (the engine's border) | no |
| 10 | `beach` stop — education | yes |
| 11 | `mountain` stop — experience | yes |
| 12 | `capital-city` stop — projects | yes |
| 13 | `park` stop — skills | yes |
| 14 | `monument` stop — awards | yes |

New sections get the next id up. Each stop also carries `area.theme` (the names in the table) and
a human label, so the engine can pick a tileset from either the id or the theme string.

## Layers

`ground` and `decoration`, both the full size of the map. `decoration` is all `0` today — nothing
is drawn above the ground yet.

## State of play

- The engine draws NPCs as coloured circles and **ignores `npc.sprite` entirely** today, so the
  sprite keys above are a contract for the art pack, not something the game reads yet.
- The engine renders tiles via `TILE_COLORS` in `packages/game/src/mainScene.ts`. Stop ids 10-14
  were added there so each theme is a distinct colour; swap that table for a real tileset later.
- `world.interactables` is in the schema but nothing emits it and the engine does not render it.
  Awards are therefore NPCs. If the engine adds support, awards could become a trophy case.
- `packages/game/public/world.json` is still the hand-written sample (themes `campus`/`office`,
  old tile ids). Regenerate it from `generateWorld` to see the real output in the game.

## Sections with no NPC module yet

`publications`, `talks` and `volunteering` are in the CV schema and the parser fills them in, but
worldgen has no module for them, so those entries never reach the game. On
`samples/daisy-hollman-cv.json` that silently drops 5 publications, 2 talks and 2 volunteering
entries — the world comes out as just Beach and Mountain Town. Worth three more modules before
any demo on a real CV.
