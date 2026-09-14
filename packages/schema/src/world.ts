/**
 * world.json — everything the game engine needs to render and run a playable world.
 *
 * Produced by:  @game-cv/worldgen (cv.json -> world.json)
 * Consumed by:  @game-cv/game     (renders it in the browser)
 *
 * Design rules:
 *  - The engine is dumb: it never reads the CV. Everything it shows comes from this file.
 *  - Coordinates are in TILES, not pixels, unless the field name says otherwise.
 *    Origin is the top-left; x grows right, y grows down.
 *  - Sprite and tileset names are keys into the shared asset pack (see /assets), not file paths.
 */

import type { CVSection } from "./cv.ts";

export interface TilePos {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A rectangular region of the map with a theme, e.g. the "campus" area where
 * education NPCs live, or the "office park" where experience NPCs live.
 * Purely decorative/organisational; the engine may draw a label when the player enters.
 */
export interface Area {
  id: string;
  label: string;
  /** Which CV section this area represents, if any. */
  section?: CVSection;
  bounds: Rect;
  /** Optional theme hint for the tileset, e.g. "campus", "office", "park". */
  theme?: string;
}

export interface TileLayer {
  /** e.g. "ground", "decoration", "above-player" */
  name: string;
  /** Row-major grid, `height` rows of `width` tile ids. 0 = empty. */
  data: number[][];
}

export interface WorldMap {
  /** Size in tiles. */
  width: number;
  height: number;
  /** Size of one tile in pixels. Tilesets in /assets must match. */
  tileSize: number;
  /** Key of the tileset in the asset pack. */
  tileset: string;
  layers: TileLayer[];
  /** Same dimensions as the layers. true = the player cannot walk here. */
  collision: boolean[][];
  areas: Area[];
}

/**
 * A single line of dialogue. Dialogue is a tiny graph: each node has text and either
 * a set of choices (branching) or a `next` pointer (linear). A node with neither ends the conversation.
 */
export interface DialogueNode {
  id: string;
  /** Who is speaking. Usually the NPC's name; may be "You" for player lines. */
  speaker?: string;
  text: string;
  choices?: DialogueChoice[];
  next?: string;
}

export interface DialogueChoice {
  text: string;
  /** DialogueNode id to jump to. */
  next: string;
}

export interface Dialogue {
  /** id of the node to start from. */
  start: string;
  nodes: DialogueNode[];
}

export interface NPC {
  id: string;
  /** Display name, e.g. "Daisy from Google". */
  name: string;
  /** Key of the sprite in the asset pack. */
  sprite: string;
  position: TilePos;
  /** Which way the NPC faces when idle. */
  facing?: "up" | "down" | "left" | "right";
  /** Traceability: which CV entry produced this NPC. */
  source: {
    section: CVSection;
    entryId: string;
  };
  dialogue: Dialogue;
  /** Short text shown above the NPC's head before the player talks to them, e.g. "2019–2023". */
  hint?: string;
}

/** Non-NPC things the player can interact with: signs, plaques, bookshelves. */
export interface Interactable {
  id: string;
  sprite: string;
  position: TilePos;
  dialogue: Dialogue;
}

export interface World {
  /** Bump when the shape of this document changes incompatibly. */
  schemaVersion: 1;
  /** Shown as the game title, e.g. "The World of Daisy". */
  title: string;
  /** Short intro text shown when the game loads. */
  intro?: string;
  player: {
    spawn: TilePos;
    sprite: string;
  };
  map: WorldMap;
  npcs: NPC[];
  interactables?: Interactable[];
  /** Which generator produced this and from what, for debugging. */
  generatedBy?: {
    tool: string;
    cvName?: string;
    generatedAt: string;
  };
}
