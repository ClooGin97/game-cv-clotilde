import type { Dialogue, NPC } from "@game-cv/schema";
import { formatRange } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per award — "Ada, who won Best Paper, Student Track". */
export const awardsModule: NpcModule = {
  section: "awards",
  areaLabel: "Monument Hill",
  theme: "monument",

  build({ cv, firstName }) {
    return (cv.awards ?? []).map((award): NPC => {
      const name = `${firstName}, who won ${award.title}`;
      const when = formatRange(award.startDate, award.endDate);

      const intro = `Hi! I'm ${firstName}. I won ${award.title}` +
        (award.issuer ? ` from ${award.issuer}` : "") +
        (when ? ` in ${when}.` : ".");

      const choices = [];
      const nodes = [];
      if (award.description) {
        choices.push({ text: "What was it for?", next: "description" });
        nodes.push({ id: "description", speaker: name, text: award.description, next: "intro" });
      }
      if (award.highlights?.length) {
        choices.push({ text: "Tell me more.", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: award.highlights.join(" "), next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${award.id}`,
        name,
        sprite: "champion",
        position: UNPLACED,
        source: { section: "awards", entryId: award.id },
        hint: when,
        dialogue,
      };
    });
  },
};
