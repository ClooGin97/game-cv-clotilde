/**
 * Tileset description for Kenney's CC0 "Roguelike/RPG pack" (see public/assets/LICENSE.md).
 *
 * The sheet is a grid of 16x16 tiles with a 1px gap between them, 57 columns wide.
 * Everything below refers to tiles by (row, column) in that grid; `frame(row, col)` turns
 * that into the flat frame index Phaser uses.
 */

export const TILESET_KEY = "roguelike-sheet";
export const TILESET_URL = `${import.meta.env.BASE_URL}assets/tiles/roguelike-sheet.png`;
export const SOURCE_TILE_SIZE = 16;
export const SHEET_SPACING = 1;
export const SHEET_COLUMNS = 57;

export const frame = (row: number, col: number): number => row * SHEET_COLUMNS + col;

/**
 * The kinds of ground we know how to draw. Each kind has a list of interchangeable "fill"
 * frames (picked per tile with a position hash for variety) and, optionally, a 3x3 "blob"
 * whose outer ring has rounded/transparent edges. The blob is used where the ground meets
 * water so islands get soft shorelines instead of hard square edges.
 */
export type GroundKind = "grass" | "sand" | "stone" | "cobble" | "dirt" | "planks";

export interface Blob {
  /** Top-left (row, col) of the 3x3 blob; centre is (row+1, col+1). */
  row: number;
  col: number;
}

export interface GroundStyle {
  /** Fill frames, roughly in order of how common they should be. */
  fills: number[];
  /** Rare accent frames (flowers etc.), used on ~1 in 12 tiles. Optional. */
  accents?: number[];
  blob?: Blob;
}

export const GROUND: Record<GroundKind, GroundStyle> = {
  grass: {
    // Mostly plain grass; the stony variant (1, 9) shows up on about 1 tile in 8.
    fills: [frame(0, 5), frame(1, 5), frame(0, 5), frame(1, 5), frame(0, 5), frame(1, 5), frame(0, 5), frame(1, 9)],
    accents: [frame(13, 3), frame(7, 3), frame(10, 3)], // blue / red / white flower patches
    blob: { row: 15, col: 2 },
  },
  sand: {
    fills: [frame(0, 8), frame(1, 8)],
    blob: { row: 21, col: 7 },
  },
  stone: {
    fills: [frame(0, 7), frame(1, 7), frame(0, 7), frame(0, 9)],
    blob: { row: 15, col: 7 },
  },
  cobble: {
    fills: [frame(2, 6), frame(3, 6)],
    // No cobblestone blob in the pack; the grey stone blob is close enough at the shoreline.
    blob: { row: 15, col: 7 },
  },
  dirt: {
    fills: [frame(0, 6), frame(1, 6)],
    blob: { row: 18, col: 2 },
  },
  planks: {
    fills: [frame(2, 8), frame(2, 9), frame(3, 8), frame(3, 9)],
  },
};

/**
 * Plain water. Only row 0 is safe to tile on its own: rows 1-4 of columns 0-1 hold a
 * 2x2-tile lily pad and a 2x2-tile rock, whose quarters look like litter when used alone.
 * Extra variety comes from flipping these per tile (see renderMap.ts).
 */
export const WATER_FRAMES = [frame(0, 0), frame(0, 1)];

/** Props drawn on the decoration layer. */
export const PROPS = {
  treeRound: frame(10, 13),
  treeRoundSmall: frame(9, 13),
  treeOrange: frame(10, 14),
  treeDark: frame(10, 15),
  pine: frame(10, 16),
  pineSmall: frame(9, 16),
  pineDark: frame(10, 18),
  pineOrange: frame(10, 17),
  bush: frame(9, 19),
  bushDark: frame(9, 21),
  bushBerries: frame(10, 24),
  bushYellowFlowers: frame(10, 25),
  cactus: frame(9, 22),
  tuft: frame(10, 22),
  tuftSmall: frame(11, 22),
  flowerBlue: frame(9, 28),
  flowerOrange: frame(9, 29),
  flowerPurple: frame(9, 30),
  flowerWhite: frame(9, 31),
  lily: frame(11, 25),
  torch: frame(7, 18),
  deadTree: frame(10, 27),
} as const;

/**
 * Small, purely visual props sprinkled on walkable ground per kind. These never affect
 * collision, so they are all things a player can plausibly walk over.
 */
export const SPRINKLE_PROPS: Record<GroundKind, number[]> = {
  grass: [PROPS.flowerBlue, PROPS.flowerOrange, PROPS.flowerPurple, PROPS.flowerWhite, PROPS.tuft, PROPS.tuftSmall, PROPS.bush],
  sand: [PROPS.tuftSmall, PROPS.tuft, PROPS.cactus, PROPS.lily],
  stone: [PROPS.pineSmall, PROPS.pineDark, PROPS.tuftSmall, PROPS.pine],
  cobble: [PROPS.torch, PROPS.bushYellowFlowers, PROPS.bush],
  dirt: [PROPS.tuftSmall],
  planks: [],
};

/** Ground kind for each area theme the generator emits. Unknown themes fall back to grass. */
export const THEME_GROUND: Record<string, GroundKind> = {
  beach: "sand",
  mountain: "stone",
  "capital-city": "cobble",
  park: "grass",
  monument: "stone",
  library: "planks",
  amphitheatre: "cobble",
  village: "dirt",
  campus: "grass",
  office: "planks",
};

export const DEFAULT_GROUND: GroundKind = "grass";
