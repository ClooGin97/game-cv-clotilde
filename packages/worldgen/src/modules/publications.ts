import type { Dialogue, NPC } from "@game-cv/schema";
import { formatRange, list, shorten } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per publication — "Daisy on P0009: MDSPAN [C++23]". */
export const publicationsModule: NpcModule = {
  section: "publications",
  areaLabel: "Library Town",
  theme: "library",

  build({ cv, firstName }) {
    return (cv.publications ?? []).map((publication): NPC => {
      const name = `${firstName} on ${shorten(publication.title)}`;
      const when = formatRange(publication.startDate, publication.endDate);

      const intro = `Hi! I'm ${firstName}. I wrote ${publication.title}` +
        (publication.venue ? ` for ${publication.venue}` : "") +
        (when ? ` in ${when}.` : ".");

      const choices = [];
      const nodes = [];
      const coAuthors = (publication.authors ?? []).filter((author) => !author.includes(firstName));
      if (coAuthors.length) {
        choices.push({ text: "Who did you write it with?", next: "authors" });
        nodes.push({ id: "authors", speaker: name, text: `With ${list(coAuthors)}.`, next: "intro" });
      }
      if (publication.highlights?.length) {
        choices.push({ text: "What's it about?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: publication.highlights.join(" "), next: "intro" });
      }
      if (publication.url) {
        choices.push({ text: "Where can I read it?", next: "url" });
        nodes.push({ id: "url", speaker: name, text: `It's at ${publication.url}.`, next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${publication.id}`,
        name,
        sprite: "researcher",
        position: UNPLACED,
        source: { section: "publications", entryId: publication.id },
        hint: when,
        dialogue,
      };
    });
  },
};
