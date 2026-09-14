# @game-cv/parser — Role 1: **Parser**

**Input:** a CV, usually a PDF. **Output:** `cv.json` matching the `CV` type in `@game-cv/schema`.

You are the top of the pipeline. Nobody is blocked on you, because the World Builder is
developing against [`fixtures/sample-cv.json`](../../fixtures/sample-cv.json) — but the demo
is only impressive if *anyone's* resume works, so robustness matters more than cleverness.

## Suggested plan

1. **Text extraction.** `pdfjs-dist` (pure JS, works in Node) or `pdf-parse`. Get plain text
   with line breaks preserved; that is usually enough.
2. **Structuring with an LLM.** Send the text to Claude with the `CV` type pasted into the
   prompt and ask for JSON only. Use tool-use / structured output so you get valid JSON back.
   The `claude-api` skill in Claude Code has current model ids and the structured-output recipe.
3. **Post-processing.** Assign stable ids (`experience-1`, `experience-2`, …), normalise dates
   to ISO strings, set `parsedAt` / `parser`, and drop anything empty.
4. **Validation.** A runtime check that the output really matches `CV` (zod or a hand-written
   check). Anything you cannot classify goes into `unclassified` rather than being dropped.
5. **CLI entry point.** `parse-cv resume.pdf > cv.json` so the Pipeline person can wire it up.

## Stretch

- Accept `.docx`, `.md`, LinkedIn export, or a plain URL.
- Cache results by file hash so re-runs are instant.

## Definition of done for the demo

Running the parser on two or three real, differently-formatted resumes produces a `cv.json`
that the World Builder's generator turns into a sensible world without hand edits.
