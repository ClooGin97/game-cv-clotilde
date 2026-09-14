/**
 * cv.json — the uniform, source-agnostic representation of a person's CV.
 *
 * Produced by:  @game-cv/parser  (PDF -> cv.json)
 * Consumed by:  @game-cv/worldgen (cv.json -> world.json)
 *
 * Design rules:
 *  - Every entry has a stable `id` so NPCs can point back at the entry they came from.
 *  - Dates are ISO-8601 strings ("2019", "2019-06", or "2019-06-15"). Use null for "present"/ongoing.
 *  - Anything not extracted from the source is omitted or null. Never invent values.
 *  - Optional sections are optional: a resume with no publications simply omits `publications`.
 */

export type ISODate = string;

/** Sections a CV entry can belong to. Each one maps to an NPC module in worldgen. */
export type CVSection =
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "awards"
  | "publications"
  | "talks"
  | "volunteering";

export interface CVMeta {
  name: string;
  /** One-line tagline, e.g. "Senior Software Engineer". */
  headline?: string;
  location?: string;
  summary?: string;
  contact?: {
    email?: string;
    phone?: string;
    website?: string;
    github?: string;
    linkedin?: string;
  };
  /** Where this cv.json came from (file name, URL) — for debugging only. */
  sourceFile?: string;
  /** ISO timestamp of when the parser produced this document. */
  parsedAt: ISODate;
  /** Name of the parser and its version, e.g. "pdf-claude@0.1.0". */
  parser?: string;
}

interface BaseEntry {
  /** Stable, unique within the document. Convention: "<section>-<n>", e.g. "experience-2". */
  id: string;
  startDate?: ISODate;
  /** null means ongoing / present. Omitted means unknown. */
  endDate?: ISODate | null;
  location?: string;
  /** Bullet points exactly as they appear (lightly cleaned). */
  highlights?: string[];
}

export interface Education extends BaseEntry {
  institution: string;
  /** e.g. "B.S.", "Ph.D.", "M.A." */
  degree?: string;
  /** e.g. "Computer Science" */
  field?: string;
  /** Raw string as written, e.g. "3.9/4.0". */
  gpa?: string;
  honors?: string[];
  courses?: string[];
}

export interface Experience extends BaseEntry {
  organization: string;
  /** May be missing when the source doesn't state it. */
  title?: string;
  /** e.g. "full-time", "internship", "contract". Free text. */
  employmentType?: string;
  technologies?: string[];
}

export interface Project extends BaseEntry {
  name: string;
  description?: string;
  url?: string;
  role?: string;
  technologies?: string[];
}

export interface SkillGroup {
  id: string;
  /** e.g. "Languages", "Frameworks", "Tools". */
  category: string;
  skills: string[];
}

export interface Award extends BaseEntry {
  title: string;
  issuer?: string;
  /** Prefer `startDate` for the award date; this is the raw text if only a year was given. */
  description?: string;
}

export interface Publication extends BaseEntry {
  title: string;
  venue?: string;
  authors?: string[];
  url?: string;
}

export interface Talk extends BaseEntry {
  title: string;
  /** Conference or venue, e.g. "CppCon 2025". */
  event?: string;
  /** e.g. "keynote", "talk", "workshop". */
  kind?: string;
  url?: string;
}

export interface Volunteering extends BaseEntry {
  organization: string;
  role?: string;
}

export interface CV {
  /** Bump when the shape of this document changes incompatibly. */
  schemaVersion: 1;
  meta: CVMeta;
  education: Education[];
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  awards?: Award[];
  publications?: Publication[];
  talks?: Talk[];
  volunteering?: Volunteering[];
  /** Anything the parser found but couldn't classify. Keep it so nothing is silently lost. */
  unclassified?: { heading: string; text: string }[];
}
