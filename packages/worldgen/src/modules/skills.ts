import type { CV, Dialogue, NPC } from "@game-cv/schema";
import { list } from "./format.ts";
import { UNPLACED, type NpcModule } from "./types.ts";

/** One NPC per skill group — "Ada on Languages". */
export const skillsModule: NpcModule = {
  section: "skills",
  areaLabel: "Park",
  theme: "park",

  build({ cv, firstName }) {
    return cv.skills
      .filter((group) => group.skills.length > 0)
      .map((group): NPC => {
        const name = `${firstName} on ${group.category}`;
        const intro = `Hi! I'm ${firstName}. Ask me about ${group.category} — I know ${list(group.skills)}.`;

        const choices = [];
        const nodes = [];
        const clauses = usedWhere(cv, group.skills);
        if (clauses.length) {
          choices.push({ text: "Where did you use these?", next: "where" });
          nodes.push({ id: "where", speaker: name, text: `I used ${clauses.join(", ")}.`, next: "intro" });
        }
        choices.push({ text: "See you around.", next: "bye" });
        nodes.push({ id: "bye", speaker: name, text: "Good luck out there!" });

        const dialogue: Dialogue = {
          start: "intro",
          nodes: [{ id: "intro", speaker: name, text: intro, choices }, ...nodes],
        };

        return {
          id: `npc-${group.id}`,
          name,
          sprite: "librarian",
          position: UNPLACED,
          source: { section: "skills", entryId: group.id },
          hint: group.category,
          dialogue,
        };
      });
  },
};

/** Jobs and projects whose technologies overlap this group, as "Go and C++ at Google" clauses. */
function usedWhere(cv: CV, skills: string[]): string[] {
  const clauses: string[] = [];
  for (const job of cv.experience) {
    const matched = overlap(skills, job.technologies);
    if (matched.length) clauses.push(`${list(matched)} at ${job.organization}`);
  }
  for (const project of cv.projects) {
    const matched = overlap(skills, project.technologies);
    if (matched.length) clauses.push(`${list(matched)} on ${project.name}`);
  }
  return clauses;
}

function overlap(skills: string[], technologies?: string[]): string[] {
  if (!technologies?.length) return [];
  const used = new Set(technologies.map((tech) => tech.toLowerCase()));
  return skills.filter((skill) => used.has(skill.toLowerCase()));
}
