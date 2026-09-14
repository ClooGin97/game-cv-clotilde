import type { Area, CVSection, NPC, Rect, TileLayer, TilePos, WorldMap } from "@game-cv/schema";

/**
 * Lays out one train stop per non-empty section, left to right, joined by rail.
 * Tile ids are placeholders (see fixtures/sample-world.ts) until the Art person ships
 * a real tileset — the engine just needs to render each id as something distinguishable.
 */
const STOP_WIDTH = 9;
const STOP_HEIGHT = 14;
const RAIL_WIDTH = 4;
const RAIL_HEIGHT = 2;
const MARGIN = 1;

/**
 * Ids 0-5 already have meanings the engine renders (see TILE_COLORS in
 * packages/game/src/mainScene.ts), so reuse those rather than redefining them:
 * 2 is its dirt path and 3 its border. Id 1 is its grass, which would paint the
 * impassable border as walkable-looking lawn.
 */
const TILE = {
  EMPTY: 0,
  OUTSIDE: 3,
  RAIL: 2,
} as const;

/**
 * Ground tile ids for stops start here, one per registered module. Keyed off the
 * module list rather than the stops a given CV happens to produce, so a theme always
 * renders as the same tile id and the art pack can map ids to tilesets.
 */
export const STOP_TILE_BASE = 10;

export interface Stop {
  id: string;
  label: string;
  theme: string;
  section: CVSection;
  /** Ground tile id for this stop. Stable per theme — see STOP_TILE_BASE. */
  tile: number;
  npcs: NPC[];
}

export interface Layout {
  map: WorldMap;
  npcs: NPC[];
  spawn: TilePos;
}

export function layoutStops(stops: Stop[], random: () => number): Layout {
  if (stops.length === 0) return emptyLayout();

  const bounds: Rect[] = [];
  let x = MARGIN;
  for (const stop of stops) {
    bounds.push({ x, y: MARGIN, width: STOP_WIDTH, height: STOP_HEIGHT });
    x += STOP_WIDTH + RAIL_WIDTH;
  }

  const railY = MARGIN + Math.floor((STOP_HEIGHT - RAIL_HEIGHT) / 2);
  const rails: Rect[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const from = bounds[i];
    const to = bounds[i + 1];
    rails.push({ x: from.x + from.width, y: railY, width: to.x - (from.x + from.width), height: RAIL_HEIGHT });
  }

  const width = x - RAIL_WIDTH + MARGIN;
  const height = MARGIN * 2 + STOP_HEIGHT;

  const ground = grid(width, height, (px, py) => {
    const stopIndex = bounds.findIndex((r) => inRect(px, py, r));
    if (stopIndex >= 0) return stops[stopIndex].tile;
    if (rails.some((r) => inRect(px, py, r))) return TILE.RAIL;
    return TILE.OUTSIDE;
  });
  const collision = grid(width, height, (px, py) => ground[py][px] === TILE.OUTSIDE);
  const decoration = grid(width, height, () => TILE.EMPTY);

  const areas: Area[] = stops.map((stop, i) => ({
    id: stop.id,
    label: stop.label,
    section: stop.section,
    bounds: bounds[i],
    theme: stop.theme,
  }));

  const npcs = stops.flatMap((stop, i) => placeInArea(stop.npcs, bounds[i], random));

  const entrance = bounds[0];
  const spawn: TilePos = { x: entrance.x + entrance.width - 2, y: entrance.y + Math.floor(entrance.height / 2) };

  const layers: TileLayer[] = [
    { name: "ground", data: ground },
    { name: "decoration", data: decoration },
  ];

  return { map: { width, height, tileSize: 32, tileset: "placeholder", layers, collision, areas }, npcs, spawn };
}

function emptyLayout(): Layout {
  const width = MARGIN * 2 + STOP_WIDTH;
  const height = MARGIN * 2 + STOP_HEIGHT;
  const ground = grid(width, height, () => STOP_TILE_BASE);
  const collision = grid(width, height, () => false);
  const decoration = grid(width, height, () => TILE.EMPTY);
  return {
    map: {
      width,
      height,
      tileSize: 32,
      tileset: "placeholder",
      layers: [
        { name: "ground", data: ground },
        { name: "decoration", data: decoration },
      ],
      collision,
      areas: [],
    },
    npcs: [],
    spawn: { x: Math.floor(width / 2), y: Math.floor(height / 2) },
  };
}

/** Spreads NPCs evenly down the middle of an area, with a little deterministic horizontal jitter. */
function placeInArea(npcs: NPC[], area: Rect, random: () => number): NPC[] {
  const pad = 1;
  const innerHeight = area.height - pad * 2 - 1;
  const innerWidth = area.width - pad * 2 - 1;
  return npcs.map((npc, i) => {
    const t = npcs.length === 1 ? 0.5 : i / (npcs.length - 1);
    const y = Math.round(area.y + pad + t * innerHeight);
    const jitterX = Math.round(random() * innerWidth);
    return { ...npc, position: { x: area.x + pad + jitterX, y }, facing: npc.facing ?? "down" };
  });
}

function grid(width: number, height: number, fill: (x: number, y: number) => number): number[][];
function grid(width: number, height: number, fill: (x: number, y: number) => boolean): boolean[][];
function grid<Cell>(width: number, height: number, fill: (x: number, y: number) => Cell): Cell[][] {
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => fill(x, y)));
}

const inRect = (x: number, y: number, r: Rect) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
