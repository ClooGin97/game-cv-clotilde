import type { Dialogue, NPC } from "@game-cv/schema";
import { article, formatRange, shorten } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per volunteering entry — "Daisy at P3HPC". */
export const volunteeringModule: NpcModule = {
  section: "volunteering",
  areaLabel: "Village",
  theme: "village",

  build({ cv, firstName }) {
    return (cv.volunteering ?? []).map((entry): NPC => {
      const name = `${firstName} at ${shorten(entry.organization)}`;
      const when = formatRange(entry.startDate, entry.endDate);
      const past = entry.endDate !== undefined && entry.endDate !== null;

      const intro = `Hi! I'm ${firstName}. I ${past ? "volunteered" : "volunteer"}` +
        (entry.role ? ` as ${article(entry.role)} ${entry.role}` : "") +
        ` at ${entry.organization}` +
        (when ? `, ${when}.` : ".");

      const choices = [];
      const nodes = [];
      if (entry.highlights?.length) {
        choices.push({ text: "What do you do there?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: entry.highlights.join(" "), next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${entry.id}`,
        name,
        sprite: "volunteer",
        position: UNPLACED,
        source: { section: "volunteering", entryId: entry.id },
        hint: when,
        dialogue,
      };
    });
  },
};
