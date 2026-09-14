/**
 * The zod schema the model fills in. It mirrors `CV` from @game-cv/schema with two differences:
 *  - No ids, parsedAt or parser fields: those are added by us afterwards, not by the model.
 *  - Every optional field is `nullable` rather than `optional`, because structured outputs
 *    require every property to be present. Nulls are stripped in `toCv`.
 */
import { z } from "zod";

const str = z.string().nullable();
const strList = z.array(z.string());

const isoDate = z
  .string()
  .describe('ISO-8601 date as written: "2019", "2019-06" or "2019-06-15". Use "present" if ongoing.')
  .nullable();

const baseEntry = {
  startDate: isoDate,
  endDate: isoDate,
  location: str,
  highlights: strList.describe("Bullet points for this entry, lightly cleaned, in order."),
};

export const RawCvSchema = z.object({
  meta: z.object({
    name: z.string(),
    headline: str.describe('One-line tagline, e.g. "Senior Software Engineer".'),
    location: str,
    summary: str,
    contact: z.object({
      email: str,
      phone: str,
      website: str,
      github: str,
      linkedin: str,
    }),
  }),
  education: z.array(
    z.object({
      ...baseEntry,
      institution: str,
      degree: str.describe('e.g. "B.S.", "Ph.D."'),
      field: str.describe('e.g. "Computer Science"'),
      gpa: str.describe('Raw string as written, e.g. "3.9/4.0".'),
      honors: strList,
      courses: strList,
    }),
  ),
  experience: z.array(
    z.object({
      ...baseEntry,
      organization: str,
      title: str,
      employmentType: str.describe('e.g. "full-time", "internship", "contract".'),
      technologies: strList,
    }),
  ),
  projects: z.array(
    z.object({
      ...baseEntry,
      name: str,
      description: str,
      url: str,
      role: str,
      technologies: strList,
    }),
  ),
  skills: z.array(
    z.object({
      category: z.string().describe('e.g. "Languages", "Frameworks". Use "Skills" if uncategorised.'),
      skills: strList,
    }),
  ),
  awards: z.array(
    z.object({
      ...baseEntry,
      title: z.string(),
      issuer: str,
      description: str,
    }),
  ),
  publications: z.array(
    z.object({
      ...baseEntry,
      title: z.string(),
      venue: str,
      authors: strList,
      url: str,
    }),
  ),
  talks: z.array(
    z.object({
      ...baseEntry,
      title: z.string(),
      event: str.describe('Conference or venue, e.g. "CppCon 2025".'),
      kind: str.describe('e.g. "keynote", "talk", "workshop", "podcast".'),
      url: str,
    }),
  ).describe("Conference talks, keynotes, invited lectures. These are NOT awards."),
  volunteering: z.array(
    z.object({
      ...baseEntry,
      organization: z.string(),
      role: str,
    }),
  ),
  unclassified: z
    .array(z.object({ heading: z.string(), text: z.string() }))
    .describe("Sections that fit none of the above. Keep the text so nothing is lost."),
});

export type RawCv = z.infer<typeof RawCvSchema>;
