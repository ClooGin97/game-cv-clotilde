import type { Dialogue, NPC } from "@game-cv/schema";
import { formatRange, list } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per project — "Ada, who built the storage layer for Tinyco". */
export const projectsModule: NpcModule = {
  section: "projects",
  areaLabel: "Capital City",
  theme: "capital-city",

  build({ cv, firstName }) {
    return cv.projects.map((project): NPC => {
      const name = `${firstName}, who built ${project.name}`;
      const years = formatRange(project.startDate, project.endDate);

      const intro = `Hey! I'm ${firstName}. I built ${project.name}` +
        (project.role ? ` as ${article(project.role)} ${project.role}` : "") +
        (years ? `, ${years}.` : ".");

      const choices = [];
      const nodes = [];
      if (project.description) {
        choices.push({ text: "What's it about?", next: "description" });
        nodes.push({ id: "description", speaker: name, text: project.description, next: "intro" });
      }
      if (project.highlights?.length) {
        choices.push({ text: "What did you build?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: project.highlights.join(" "), next: "intro" });
      }
      if (project.technologies?.length) {
        choices.push({ text: "What tech did you use?", next: "tech" });
        nodes.push({ id: "tech", speaker: name, text: `Mostly ${list(project.technologies)}.`, next: "intro" });
      }
      if (project.url) {
        choices.push({ text: "Where can I see it?", next: "url" });
        nodes.push({ id: "url", speaker: name, text: `It's up at ${project.url}.`, next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${project.id}`,
        name,
        sprite: "builder",
        position: UNPLACED,
        source: { section: "projects", entryId: project.id },
        hint: years,
        dialogue,
      };
    });
  },
};

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}
