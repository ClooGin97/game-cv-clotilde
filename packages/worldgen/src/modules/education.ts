import type { Dialogue, NPC } from "@game-cv/schema";
import { article, formatRange, list } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/**
 * Example module: one NPC per education entry.
 *
 * This is deliberately template-based so it works with no API key. A later version
 * can ask an LLM to write livelier dialogue from the same entry — the module
 * interface does not change.
 */
export const educationModule: NpcModule = {
  section: "education",
  areaLabel: "Beach",
  theme: "beach",

  build({ cv, firstName }) {
    return cv.education.map((edu): NPC => {
      const name = `${firstName} from ${edu.institution}`;
      const years = formatRange(edu.startDate, edu.endDate);

      const degree = [edu.degree, edu.field ? `in ${edu.field}` : undefined].filter(Boolean).join(" ");
      const intro = `Oh hey! I'm ${firstName}, back in my ${edu.institution} days.` +
        (degree ? ` I did ${article(degree)} ${degree} here${years ? ` from ${years}` : ""}.` : "");

      const choices = [];
      const nodes = [];
      if (edu.gpa || edu.honors?.length) {
        choices.push({ text: "How did you do?", next: "grades" });
        nodes.push({
          id: "grades",
          speaker: name,
          text: [edu.gpa && `I finished with a ${edu.gpa} GPA.`, edu.honors?.length && `I also got ${list(edu.honors)}.`]
            .filter(Boolean)
            .join(" "),
          next: "intro",
        });
      }
      if (edu.highlights?.length) {
        choices.push({ text: "What did you work on?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: edu.highlights.join(" "), next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${edu.id}`,
        name,
        sprite: "student",
        position: UNPLACED,
        source: { section: "education", entryId: edu.id },
        hint: years,
        dialogue,
      };
    });
  },
};

