import type { Dialogue, NPC } from "@game-cv/schema";
import { article, formatRange, shorten } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per talk — "Daisy at CppCon 2025". */
export const talksModule: NpcModule = {
  section: "talks",
  areaLabel: "Amphitheatre",
  theme: "amphitheatre",

  build({ cv, firstName }) {
    return (cv.talks ?? []).map((talk): NPC => {
      const name = talk.event ? `${firstName} at ${shorten(talk.event)}` : `${firstName} on ${shorten(talk.title)}`;
      const when = formatRange(talk.startDate, talk.endDate);
      const kind = talk.kind ?? "talk";

      // "at CppCon 2025 in 2025" — skip the year when the event name already carries it.
      const showWhen = when && !(talk.event ?? "").includes(when);

      const intro = `Hi! I'm ${firstName}. I gave ${article(kind)} ${kind} called ${talk.title}` +
        (talk.event ? ` at ${talk.event}` : "") +
        (showWhen ? ` in ${when}.` : ".");

      const choices = [];
      const nodes = [];
      if (talk.highlights?.length) {
        choices.push({ text: "What was it about?", next: "highlights" });
        nodes.push({ id: "highlights", speaker: name, text: talk.highlights.join(" "), next: "intro" });
      }
      if (talk.url) {
        choices.push({ text: "Where can I watch it?", next: "url" });
        nodes.push({ id: "url", speaker: name, text: `It's up at ${talk.url}.`, next: "intro" });
      }
      choices.push({ text: "See you around.", next: "bye" });
      nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

      const dialogue: Dialogue = {
        start: "intro",
        nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
      };

      return {
        id: `npc-${talk.id}`,
        name,
        sprite: "speaker",
        position: UNPLACED,
        source: { section: "talks", entryId: talk.id },
        hint: when,
        dialogue,
      };
    });
  },
};
