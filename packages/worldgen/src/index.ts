import type { CV, World } from "@game-cv/schema";
export { enrichWorldDialogue, type CacheStore, type EnrichOptions } from "./dialogue/enrich.ts";
export { fileCache } from "./dialogue/fileCache.ts";
export { buildDialogue, type DialogueSpec, type Topic } from "./dialogue/builder.ts";
import { educationModule } from "./modules/education.ts";
import { experienceModule } from "./modules/experience.ts";
import { projectsModule } from "./modules/projects.ts";
import { skillsModule } from "./modules/skills.ts";
import { awardsModule } from "./modules/awards.ts";
import { publicationsModule } from "./modules/publications.ts";
import { talksModule } from "./modules/talks.ts";
import { volunteeringModule } from "./modules/volunteering.ts";
import type { ModuleContext, NpcModule } from "./modules/types.ts";
import { layoutStops, STOP_TILE_BASE, type Stop } from "./layout.ts";
import { createRandom } from "./random.ts";

export type { ModuleContext, NpcModule } from "./modules/types.ts";
export {
  educationModule,
  experienceModule,
  projectsModule,
  skillsModule,
  awardsModule,
  publicationsModule,
  talksModule,
  volunteeringModule,
};

/**
 * Register new section modules here. Order = order of stops along the train line, and
 * a module's position sets its ground tile id — so append rather than insert, or the
 * art pack's id-to-tileset mapping shifts underneath it.
 */
export const modules: NpcModule[] = [
  educationModule,
  experienceModule,
  projectsModule,
  skillsModule,
  awardsModule,
  publicationsModule,
  talksModule,
  volunteeringModule,
];

/**
 * Turn a parsed CV into a playable world.
 *
 * Steps (see README):
 *  1. Run every module to get NPCs grouped by section.
 *  2. Lay out one train stop per non-empty section on a tile map.
 *  3. Place each section's NPCs inside its stop, replacing UNPLACED.
 *  4. Pick a spawn point on the connecting rail.
 */
export function generateWorld(cv: CV): World {
  const firstName = cv.meta.name.split(" ")[0] || cv.meta.name;
  const random = createRandom(JSON.stringify(cv));
  const ctx: ModuleContext = { cv, firstName, random };

  const stops: Stop[] = modules
    .map((mod, i) => ({
      id: `area-${mod.section}`,
      label: mod.areaLabel,
      theme: mod.theme,
      section: mod.section,
      tile: STOP_TILE_BASE + i,
      npcs: mod.build(ctx),
    }))
    .filter((stop) => stop.npcs.length > 0);

  const { map, npcs, spawn } = layoutStops(stops, random);

  return {
    schemaVersion: 1,
    title: `The World of ${cv.meta.name}`,
    intro: `Walk around and talk to the different ${firstName}s to learn about their career. Arrow keys to move, space to talk.`,
    player: { spawn, sprite: "player" },
    map,
    npcs,
    generatedBy: { tool: "@game-cv/worldgen", cvName: cv.meta.name, generatedAt: new Date().toISOString() },
  };
}
