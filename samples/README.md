# samples

Test input for the Parser: four resumes, four layouts, four different ways to go wrong.

**Everyone here is invented.** No real person's CV is in this directory, so these can be
committed, shared in the demo, and pasted into an LLM prompt without asking anyone's permission.
The institutions and journals are real; the people, employers and publications are not.

| File | Who | Layout | Pages |
|---|---|---|---|
| `chronological-swe.pdf` | Maya Okonkwo, backend engineer | Single column, classic reverse-chronological | 1 |
| `two-column-designer.pdf` | Tomás Ferreira, product designer | Dark sidebar + main column | 1 |
| `academic-cv.pdf` | Priya Raghunathan, professor | Serif academic CV, many sections | 2 |
| `career-changer.pdf` | Dani Whitfield, teacher → analyst | Skills-first functional layout | 1 |

## What each one is for

**`chronological-swe.pdf`** — the baseline. If this does not parse cleanly nothing else will.
Covers `education`, `experience`, `projects`, `skills`, full `contact`. Dates are right-aligned,
which means they extract onto their **own line**, separated from the employer they belong to:

```
Northwind Logistics
Mar 2021 – Present
Staff Software Engineer
Lisbon, Portugal
```

Associating those four lines with one entry is the whole job. Also has an ongoing role
(`Present` → `endDate: null`) and a GPA written as `3.9/4.0`.

**`two-column-designer.pdf`** — the reading-order test. Text extraction returns the **entire
sidebar first**, then the main column: `CONTACT`, `SKILLS`, `TOOLS`, `LANGUAGES`, `EDUCATION`,
and only then `PROFILE`, `EXPERIENCE`, `SELECTED PROJECTS`. A parser that assumes a heading
applies to everything below it until the next heading will attach the entire work history to
`EDUCATION`. Also: `LANGUAGES` (spoken) is not `skills.category = "Languages"` (programming) —
worth getting right, since every other resume means the other one.

**`academic-cv.pdf`** — the long tail. Exercises `publications` (11 of them, numbered, with
authors, venue and year to split apart) and `awards`, across a page break. Several sections have
no home in the `CV` type at all — `Grants`, `Invited Talks`, `Teaching`, `Students Supervised`,
`Professional Service` — so this is the sample that proves `unclassified` works. Per the schema's
rule, they must land there rather than be dropped.

**`career-changer.pdf`** — the degraded case. No GPA, year-only dates, an explicit career break,
an *ongoing* qualification ("expected completion 2026"), and `volunteering`. `CORE SKILLS` is a
three-column grid that extracts column-by-column, so the visual row order is lost. The headline
contains an arrow (`Secondary Teacher → Data Analyst`) that survives extraction as a real `→`.

## Adding more

Real resumes are better than invented ones — if someone gives you theirs **and consents to it
being in a public repo**, add it. Otherwise invent one, and aim it at something the four above do
not already break: a scanned/image-only PDF, a one-page PDF with no headings at all, or a
non-English CV.
