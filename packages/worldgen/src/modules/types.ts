import type { CV, CVSection, NPC } from "@game-cv/schema";

/**
 * Context handed to every NPC module. Modules should not need anything else.
 */
export interface ModuleContext {
  /** The whole CV, in case a module wants cross-references (e.g. skills used at a job). */
  cv: CV;
  /** The person's first name, for NPC names like "Daisy from Google". */
  firstName: string;
  /** Deterministic RNG so the same CV always produces the same world. */
  random: () => number;
}

/**
 * An NPC module turns one section of the CV into zero or more NPCs.
 *
 * Modules do NOT decide positions — they return NPCs with a placeholder position
 * and the layout step places them inside the section's area on the map.
 * That keeps "what does an education NPC say" separate from "where does it stand".
 */
export interface NpcModule {
  section: CVSection;
  /** Human-readable label for the area this section becomes, e.g. "Campus". */
  areaLabel: string;
  /** Tileset theme hint for the area, e.g. "campus", "office". */
  theme: string;
  build(ctx: ModuleContext): NPC[];
}

/** Position used by modules; replaced by the layout step. */
export const UNPLACED = { x: -1, y: -1 } as const;
