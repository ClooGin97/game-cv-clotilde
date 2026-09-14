/**
 * RawCv (what the model produced) -> CV (the shared contract).
 * Strips nulls, drops empty arrays, assigns stable ids, converts "present" to null end dates.
 */
import type { CV, CVSection, NpcDialogue } from "@game-cv/schema";
import type { RawCv } from "./schema.ts";

const opt = <T>(v: T | null): T | undefined => (v === null || v === "" ? undefined : v);
const list = (v: string[]): string[] | undefined => (v.length ? v : undefined);
const some = <T>(v: T[] | undefined): T[] | undefined => (v && v.length ? v : undefined);

/** "present" -> null (ongoing). null -> undefined (unknown). */
function endDate(v: string | null): string | null | undefined {
  if (v === null || v === "") return undefined;
  if (/^(present|current|now|ongoing)$/i.test(v.trim())) return null;
  return v;
}

/** Keep only entries whose key field (institution, organization, name) the model actually found. */
function present<T, K extends keyof T>(items: T[], key: K): (T & Record<K, NonNullable<T[K]>>)[] {
  return items.filter((e): e is T & Record<K, NonNullable<T[K]>> => e[key] !== null && e[key] !== "");
}

const id = (section: CVSection, i: number) => `${section}-${i + 1}`;

type RawDialogue = { intro: string; topics: { label: string; lines: string[] | string }[]; farewell: string };
function dialogue(d: RawDialogue | null | undefined): NpcDialogue | undefined {
  if (!d || !d.intro) return undefined;
  const topics = d.topics
    .map((t) => ({ label: t.label, lines: typeof t.lines === "string" ? [t.lines] : t.lines.filter(Boolean) }))
    .filter((t) => t.label && t.lines.length);
  return { intro: d.intro, topics, farewell: d.farewell || "See you around!" };
}

type RawBase = {
  startDate: string | null;
  endDate: string | null;
  location: string | null;
  highlights: string[];
  dialogue: RawDialogue;
};
const base = (e: RawBase) => ({
  startDate: opt(e.startDate),
  endDate: endDate(e.endDate),
  location: opt(e.location),
  highlights: list(e.highlights),
  dialogue: dialogue(e.dialogue),
});

export function toCv(raw: RawCv, meta: { sourceFile?: string; parser: string }): CV {
  const contact = {
    email: opt(raw.meta.contact.email),
    phone: opt(raw.meta.contact.phone),
    website: opt(raw.meta.contact.website),
    github: opt(raw.meta.contact.github),
    linkedin: opt(raw.meta.contact.linkedin),
  };
  const hasContact = Object.values(contact).some(Boolean);

  return {
    schemaVersion: 1,
    meta: {
      name: raw.meta.name,
      headline: opt(raw.meta.headline),
      location: opt(raw.meta.location),
      summary: opt(raw.meta.summary),
      contact: hasContact ? contact : undefined,
      sourceFile: meta.sourceFile,
      parsedAt: new Date().toISOString(),
      parser: meta.parser,
    },
    education: present(raw.education, "institution").map((e, i) => ({
      id: id("education", i),
      ...base(e),
      institution: e.institution,
      degree: opt(e.degree),
      field: opt(e.field),
      gpa: opt(e.gpa),
      honors: list(e.honors),
      courses: list(e.courses),
    })),
    experience: present(raw.experience, "organization").map((e, i) => ({
      id: id("experience", i),
      ...base(e),
      organization: e.organization,
      title: opt(e.title),
      employmentType: opt(e.employmentType),
      technologies: list(e.technologies),
    })),
    projects: present(raw.projects, "name").map((e, i) => ({
      id: id("projects", i),
      ...base(e),
      name: e.name,
      description: opt(e.description),
      url: opt(e.url),
      role: opt(e.role),
      technologies: list(e.technologies),
    })),
    skills: raw.skills
      .filter((s) => s.skills.length)
      .map((s, i) => ({ id: id("skills", i), category: s.category, skills: s.skills, dialogue: dialogue(s.dialogue) })),
    awards: some(
      raw.awards.map((e, i) => ({
        id: id("awards", i),
        ...base(e),
        title: e.title,
        issuer: opt(e.issuer),
        description: opt(e.description),
      })),
    ),
    publications: some(
      raw.publications.map((e, i) => ({
        id: id("publications", i),
        ...base(e),
        title: e.title,
        venue: opt(e.venue),
        authors: list(e.authors),
        url: opt(e.url),
      })),
    ),
    talks: some(
      raw.talks.map((e, i) => ({
        id: id("talks", i),
        ...base(e),
        title: e.title,
        event: opt(e.event),
        kind: opt(e.kind),
        url: opt(e.url),
      })),
    ),
    volunteering: some(
      raw.volunteering.map((e, i) => ({
        id: id("volunteering", i),
        ...base(e),
        organization: e.organization,
        role: opt(e.role),
      })),
    ),
    unclassified: some(raw.unclassified),
  };
}
