import type { CV, World } from "@game-cv/schema";
import { educationModule } from "./modules/education.ts";
import type { NpcModule } from "./modules/types.ts";

export type { ModuleContext, NpcModule } from "./modules/types.ts";
export { educationModule };

/** Register new section modules here. Order = order of areas on the map. */
export const modules: NpcModule[] = [educationModule];

/**
 * Turn a parsed CV into a playable world.
 *
 * Steps (see README):
 *  1. Run every module to get NPCs grouped by section.
 *  2. Lay out one area per non-empty section on a tile map.
 *  3. Place each section's NPCs inside its area, replacing UNPLACED.
 *  4. Pick a spawn point on the connecting path.
 */
export function generateWorld(_cv: CV): World {
  throw new Error("generateWorld is not implemented yet — this is the World Builder role's job");
}
