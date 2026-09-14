import type { Dialogue, NPC } from "@game-cv/schema";
import { formatRange, list } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per job — "Daisy from Google". The most important module: see the README. */
export const experienceModule: NpcModule = {
  section: "experience",
  areaLabel: "Mountain Town",
  theme: "mountain",

  build({ cv, firstName }) {
    return cv.experience.map((job): NPC => {
      const name = `${firstName} from ${job.organization}`;
      const years = formatRange(job.startDate, job.endDate);

      const intro = `Hi! This is me at ${job.organization}` +
        (job.title ? `, working as ${job.title}` : "") +
        (years ? ` from ${years}` : "") +
        (job.location ? ` in ${job.location}` : "") + ".";

      const choices = [];
      const nodes = [];
      if (job.highlights?.length) {
        choices.push({ text: "What did you work on?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: job.highlights.join(" "), next: "intro" });
      }
      if (job.technologies?.length) {
        choices.push({ text: "What tech did you use?", next: "tech" });
        nodes.push({ id: "tech", speaker: name, text: `Mostly ${list(job.technologies)}.`, next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${job.id}`,
        name,
        sprite: "engineer",
        position: UNPLACED,
        source: { section: "experience", entryId: job.id },
        hint: years,
        dialogue,
      };
    });
  },
};
