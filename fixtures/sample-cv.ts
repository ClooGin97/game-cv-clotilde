/**
 * A hand-written cv.json for a fictional person. This is what the World Builder
 * develops against until the Parser produces real output.
 *
 * Regenerate the JSON with `npm run fixtures`.
 */
import type { CV } from "@game-cv/schema";

export const sampleCv = {
  schemaVersion: 1,
  meta: {
    name: "Ada Example",
    headline: "Software Engineer",
    location: "Portland, OR",
    summary:
      "Backend engineer who likes distributed systems, teaching, and building small games on weekends.",
    contact: {
      email: "ada@example.com",
      website: "https://ada.example.com",
      github: "adaexample",
    },
    sourceFile: "ada-example-resume.pdf",
    parsedAt: "2026-09-14T00:00:00Z",
    parser: "hand-written@0",
  },
  education: [
    {
      id: "education-1",
      institution: "Reed College",
      degree: "B.A.",
      field: "Computer Science",
      startDate: "2014-09",
      endDate: "2018-05",
      location: "Portland, OR",
      gpa: "3.8/4.0",
      honors: ["Phi Beta Kappa"],
      highlights: ["Senior thesis on consensus protocols in unreliable networks"],
    },
  ],
  experience: [
    {
      id: "experience-1",
      organization: "Google",
      title: "Software Engineer",
      employmentType: "full-time",
      startDate: "2018-08",
      endDate: "2022-03",
      location: "Seattle, WA",
      highlights: [
        "Built the storage layer for an internal metrics pipeline handling 2M events/sec",
        "Led a team of four on the migration from a monolith to services",
        "Mentored six interns across three summers",
      ],
      technologies: ["Go", "C++", "Spanner", "Kubernetes"],
    },
    {
      id: "experience-2",
      organization: "Tinyco",
      title: "Staff Engineer",
      employmentType: "full-time",
      startDate: "2022-04",
      endDate: null,
      location: "Remote",
      highlights: [
        "First engineering hire; designed the initial architecture",
        "Shipped the public API used by 300+ customers",
      ],
      technologies: ["TypeScript", "Postgres", "AWS"],
    },
  ],
  projects: [
    {
      id: "projects-1",
      name: "Pocket Raycaster",
      description: "A 400-line raycasting engine that runs in a terminal.",
      url: "https://github.com/adaexample/pocket-raycaster",
      startDate: "2021",
      technologies: ["Rust"],
    },
  ],
  skills: [
    { id: "skills-1", category: "Languages", skills: ["Go", "TypeScript", "Rust", "C++", "Python"] },
    { id: "skills-2", category: "Infrastructure", skills: ["Kubernetes", "Postgres", "AWS", "Terraform"] },
  ],
  awards: [
    {
      id: "awards-1",
      title: "Best Paper, Student Track",
      issuer: "PDX Systems Workshop",
      startDate: "2018",
    },
  ],
} satisfies CV;
