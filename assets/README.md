# assets

The art the game renders, plus the keys that `world.json` refers to. Owned by Role 4
(Pipeline, Art & Demo); consumed by the Game Engine, targeted by the World Builder.

`world.json` never contains file paths. It contains **keys** — `map.tileset` is a tileset key,
`npc.sprite` and `player.sprite` are sprite keys — and this directory decides what those keys
look like. [`asset-pack.json`](asset-pack.json) is the machine-readable version of the tables
below; load it in the engine rather than hard-coding frame numbers.

## The pack

[`tiny-dungeon/`](tiny-dungeon) — Kenney *Tiny Dungeon* 1.0, CC0. See
[its LICENSE.md](tiny-dungeon/LICENSE.md). 16×16 tiles, 12×11 = 132 frames.

Use `tiny-dungeon/Tilemap/tilemap_packed.png` in the engine: it is tightly packed, so frame *n*
sits at `(n % 12, floor(n / 12))` with no margin or spacing. (`tilemap.png` is the same sheet with
1px spacing, for Tiled; `Tiled/` has a ready-made `.tsx`.)

**[`tiny-dungeon/frame-index.png`](tiny-dungeon/frame-index.png) shows every frame with its
number on it** — read new frame numbers off that image.

## Where this lands in a build

`game-cv build` copies this whole directory to **`art/`** in the output, not `assets/` — a
bundler puts its own output in `assets/` and the two would merge. Paths inside
`asset-pack.json` are relative to the pack itself, so the engine needs exactly one URL:

```js
const pack = await fetch("art/asset-pack.json").then((r) => r.json());
// pack.tilesets["tiny-dungeon"].image -> "tiny-dungeon/Tilemap/tilemap_packed.png"
// so the sheet is at  art/tiny-dungeon/Tilemap/tilemap_packed.png
```

## Tileset keys

| key | image |
|---|---|
| `tiny-dungeon` | `tiny-dungeon/Tilemap/tilemap_packed.png` |

## Tile ids

Tile ids in `map.layers[].data` are **semantic**, not frame numbers — worldgen says "grass" and
the art decides what grass is. `asset-pack.json` maps them per tileset.

| id | meaning | frame | looks like |
|---|---|---|---|
| 0 | empty — **draw nothing** | — | (sentinel, see below) |
| 1 | `GRASS` — open ground | 48 | plain sand floor |
| 2 | `PATH` — connecting path | 24 | dark floor with gravel |
| 3 | `WALL` — solid, blocks movement | 40 | grey brick wall |
| 4 | `FLOOR` — interior ground | 0 | plain dark floor |
| 5 | `TREE` — blocking decoration | 64 | stone pillar |

**Id 0 is a sentinel, not frame 0.** The schema defines `0 = empty` in a layer grid, but frame 0
is a real tile in this sheet (it is what id 4 uses). An engine that renders `data[y][x]` straight
as a frame number will carpet the decoration layer in dark floor. Skip 0, then look the id up.

Tiny Dungeon is dungeon-themed, so `GRASS` is sand and `TREE` is a pillar — they are the
walkable-ground and blocking-decoration slots, dressed in what this pack has. Renaming the ids to
something theme-neutral is a schema change and belongs to the World Builder.

## Sprite keys

| key | frame | looks like |
|---|---|---|
| `player` | 97 | knight, visor up |
| `student` | 85 | young figure, plain clothes |
| `engineer` | 111 | bearded figure, hooded |

These are single frames, not animation strips — this pack has one pose per character, so NPCs face
whatever way `facing` says by mirroring at most. Every sprite key the World Builder emits must
exist here: **adding an NPC module means adding its sprite key to `asset-pack.json` in the same
change**, or the engine gets a key it cannot draw.

## Note on tile size

This pack is 16px. `fixtures/sample-world.ts` says `tileSize: 32`. Whoever wires the engine picks
one: render at 2× (nearest-neighbour, keeps the pixel art crisp) or set `tileSize: 16` in worldgen
output. The asset pack reports the true source size, 16.
