import Phaser from "phaser";
import type { World, WorldMap } from "@game-cv/schema";
import {
  DEFAULT_GROUND,
  frame,
  GROUND,
  PROPS,
  SHEET_SPACING,
  SOURCE_TILE_SIZE,
  SPRINKLE_PROPS,
  THEME_GROUND,
  TILESET_KEY,
  TILESET_URL,
  WATER_FRAMES,
  type GroundKind,
} from "./tileset.ts";

/**
 * Two tile-id conventions exist in world.json files:
 *
 *  - "fixture" (fixtures/sample-world.ts): 0 empty, 1 grass, 2 path, 3 water/border,
 *    4 building floor, 5 tree (decoration layer).
 *  - "generator" (packages/worldgen/src/layout.ts): 0 empty, 1 OUTSIDE (impassable),
 *    2 rail/path, 10+N the N-th area ("stop"). The area's `theme` decides its ground.
 *
 * A world is treated as generator-style if any ground tile id is >= 10.
 */
type Cell = GroundKind | "water" | null;

/** Chance (out of 100) that an eligible walkable tile gets a small decorative prop. */
const SPRINKLE_PERCENT = 6;
/** One in this many ground tiles uses an "accent" fill (flower patches etc.). */
const ACCENT_ONE_IN = 20;

/** Call from the scene's preload(). */
export function preloadTiles(scene: Phaser.Scene): void {
  scene.load.image(TILESET_KEY, TILESET_URL);
}

/**
 * Builds the tilemap layers for `world.map` (base water, ground, decoration) and adds them
 * to the scene at depth 0 in that order. Call this before creating sprites so they draw on
 * top. Collision is untouched: the scene keeps using `map.collision`.
 */
export function renderMap(scene: Phaser.Scene, world: World): Phaser.Tilemaps.Tilemap {
  const { map } = world;
  const scale = map.tileSize / SOURCE_TILE_SIZE;

  // Nearest-neighbour so 16px tiles scale up crisply (WebGL only; Canvas ignores this).
  scene.textures.get(TILESET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

  const tilemap = scene.make.tilemap({
    tileWidth: SOURCE_TILE_SIZE,
    tileHeight: SOURCE_TILE_SIZE,
    width: map.width,
    height: map.height,
  });
  const tileset = tilemap.addTilesetImage(TILESET_KEY, TILESET_KEY, SOURCE_TILE_SIZE, SOURCE_TILE_SIZE, 0, SHEET_SPACING);
  if (!tileset) throw new Error(`Tileset texture "${TILESET_KEY}" was not loaded; call preloadTiles() in preload().`);

  const base = createLayer(tilemap, "base", tileset, scale);
  const ground = createLayer(tilemap, "ground", tileset, scale);
  const decoration = createLayer(tilemap, "decoration", tileset, scale);

  const cells = classifyGround(map);
  const isWater = (x: number, y: number): boolean => cells[y]?.[x] === "water";

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const cell = cells[y][x];
      if (cell === null) continue;

      const waterAround = { n: isWater(x, y - 1), s: isWater(x, y + 1), w: isWater(x - 1, y), e: isWater(x + 1, y) };
      const nearWater = waterAround.n || waterAround.s || waterAround.w || waterAround.e;

      if (cell === "water" || nearWater) flipForVariety(base.putTileAt(waterFrame(x, y), x, y), x, y);
      if (cell !== "water") {
        const tile = ground.putTileAt(groundFrame(cell, x, y, waterAround), x, y);
        // Edge tiles have a fixed orientation; plain fills can be mirrored for free variety.
        if (!nearWater) flipForVariety(tile, x, y);
      }
    }
  }

  placeDecorations(decoration, world, cells);
  return tilemap;
}

function createLayer(
  tilemap: Phaser.Tilemaps.Tilemap,
  name: string,
  tileset: Phaser.Tilemaps.Tileset,
  scale: number
): Phaser.Tilemaps.TilemapLayer {
  const layer = tilemap.createBlankLayer(name, tileset);
  if (!layer) throw new Error(`Could not create tilemap layer "${name}"`);
  layer.setScale(scale);
  return layer;
}

/** Maps every ground tile id to what we should draw there. */
function classifyGround(map: WorldMap): Cell[][] {
  const groundLayer = map.layers.find((l) => l.name === "ground") ?? map.layers[0];
  const data = groundLayer?.data ?? [];
  const generatorStyle = data.some((row) => row.some((id) => id >= 10));

  const areaKind = (x: number, y: number, id: number): GroundKind => {
    const byBounds = map.areas.find(
      (a) => x >= a.bounds.x && x < a.bounds.x + a.bounds.width && y >= a.bounds.y && y < a.bounds.y + a.bounds.height
    );
    const area = byBounds ?? map.areas[id - 10];
    return (area?.theme && THEME_GROUND[area.theme]) || DEFAULT_GROUND;
  };

  const classify = (x: number, y: number, id: number): Cell => {
    if (id === 0) return null;
    if (generatorStyle) {
      if (id === 1) return "water";
      if (id === 2) return "dirt";
      if (id >= 10) return areaKind(x, y, id);
      return DEFAULT_GROUND;
    }
    switch (id) {
      case 1: return "grass";
      case 2: return "dirt";
      case 3: return "water";
      case 4: return "planks";
      default: return DEFAULT_GROUND;
    }
  };

  const cells: Cell[][] = [];
  for (let y = 0; y < map.height; y++) {
    const row: Cell[] = [];
    for (let x = 0; x < map.width; x++) row.push(classify(x, y, data[y]?.[x] ?? 0));
    cells.push(row);
  }
  return cells;
}

interface WaterAround {
  n: boolean;
  s: boolean;
  w: boolean;
  e: boolean;
}

function groundFrame(kind: GroundKind, x: number, y: number, water: WaterAround): number {
  const style = GROUND[kind];
  const edge = style.blob && blobEdge(water);
  if (style.blob && edge) return frame(style.blob.row + edge.dy, style.blob.col + edge.dx);

  const h = hash(x, y, 1);
  if (style.accents && style.accents.length > 0 && h % ACCENT_ONE_IN === 0) {
    return style.accents[hash(x, y, 2) % style.accents.length];
  }
  return style.fills[h % style.fills.length];
}

/**
 * Which tile of a 3x3 blob to use so the transparent, rounded side faces the water.
 * Returns null when the pack has no matching piece (e.g. water on both sides), in which case
 * the caller draws the plain centre tile.
 */
function blobEdge(w: WaterAround): { dx: number; dy: number } | null {
  const count = Number(w.n) + Number(w.s) + Number(w.w) + Number(w.e);
  if (count === 0) return null;
  if (w.n && w.w && count === 2) return { dx: 0, dy: 0 };
  if (w.n && w.e && count === 2) return { dx: 2, dy: 0 };
  if (w.s && w.w && count === 2) return { dx: 0, dy: 2 };
  if (w.s && w.e && count === 2) return { dx: 2, dy: 2 };
  if (count === 1) {
    if (w.n) return { dx: 1, dy: 0 };
    if (w.s) return { dx: 1, dy: 2 };
    if (w.w) return { dx: 0, dy: 1 };
    return { dx: 2, dy: 1 };
  }
  return null;
}

/** Mirrors a symmetric-enough tile horizontally/vertically based on its position. */
function flipForVariety(tile: Phaser.Tilemaps.Tile | null, x: number, y: number): void {
  if (!tile) return;
  const h = hash(x, y, 7);
  tile.flipX = (h & 1) === 1;
  tile.flipY = (h & 2) === 2;
}

function waterFrame(x: number, y: number): number {
  return WATER_FRAMES[hash(x, y, 3) % WATER_FRAMES.length];
}

/**
 * Decoration layer: explicit ids from the world's "decoration" layer (5 = tree), plus a
 * deterministic sprinkle of small props on walkable tiles away from NPCs and the spawn.
 * Props are purely visual; collision comes from `map.collision` and is not changed here.
 */
function placeDecorations(layer: Phaser.Tilemaps.TilemapLayer, world: World, cells: Cell[][]): void {
  const { map } = world;
  const decorationData = map.layers.find((l) => l.name === "decoration")?.data;

  const reserved = new Set<string>();
  const reserve = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) reserved.add(`${x + dx},${y + dy}`);
  };
  reserve(world.player.spawn.x, world.player.spawn.y);
  for (const npc of world.npcs) reserve(npc.position.x, npc.position.y);
  for (const item of world.interactables ?? []) reserve(item.position.x, item.position.y);

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const explicit = decorationData?.[y]?.[x] ?? 0;
      if (explicit === 5) {
        layer.putTileAt(hash(x, y, 4) % 3 === 0 ? PROPS.treeDark : PROPS.treeRound, x, y);
        continue;
      }
      if (explicit !== 0) continue;

      const kind = cells[y][x];
      if (kind === null || kind === "water") continue;
      if (map.collision[y]?.[x]) continue;
      if (reserved.has(`${x},${y}`)) continue;

      const options = SPRINKLE_PROPS[kind];
      if (options.length === 0) continue;
      const h = hash(x, y, 5);
      if (h % 100 >= SPRINKLE_PERCENT) continue;
      layer.putTileAt(options[hash(x, y, 6) % options.length], x, y);
    }
  }
}

/** Small integer hash of a tile position so variety is stable between frames and reloads. */
function hash(x: number, y: number, salt: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
