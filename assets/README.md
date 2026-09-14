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

| Id | Meaning | Walkable |
|---|---|---|
| 0 | empty (decoration layer default) | — |
| 1 | outside the line — the map border | no |
| 2 | rail, connecting the stops | yes |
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

## Open with the other roles

- **Engine:** `world.interactables` exists in the schema but nothing emits or renders it, and there
  are none in `fixtures/sample-world.json`. Awards are NPCs for now. Say if you plan to support it
  and awards can become a trophy case instead.
- **Engine:** five stops is a ~63×16 map, so it is a long walk end to end. A camera that follows the
  player is enough; fast travel between stops is the stretch version.
- **Art:** the six sprite keys and eight tile ids above are the whole surface. Anything else in a
  pack is unused.
