# @game-cv/parser — Role 1: **Parser**

**Input:** a CV as PDF, HTML, Markdown or plain text. **Output:** `cv.json` matching the `CV` type
in `@game-cv/schema`.

## How it works

One API call, no agent loop:

1. A PDF is sent to Claude Sonnet as a native document block (no text extraction step; Claude sees
   the layout). HTML is stripped to text; Markdown and text are sent as-is.
2. Structured output forces the response to match [`src/schema.ts`](src/schema.ts), a zod mirror of
   the `CV` type. The system prompt says: copy facts, never invent, keep every bullet.
3. [`src/convert.ts`](src/convert.ts) strips nulls, assigns ids like `experience-1`, turns
   `"present"` end dates into `null`, and stamps `parsedAt` / `parser`.

## Running it

```bash
cp .env.example .env      # put your ANTHROPIC_API_KEY in it
npm run parse -- samples/ada-example.pdf cv.json
```

Or from code: `parseCv(bytes, { sourceFile: "resume.pdf" })` in [`src/index.ts`](src/index.ts).

## If a resume parses badly

Fix the system prompt in `src/index.ts` first; that beats adding a second pass. Add a field
description in `src/schema.ts` if the model keeps misplacing a particular value.

## Stretch

- `.docx` input (convert with `mammoth` to HTML, then reuse the HTML path).
- Cache by file hash so re-runs are free.
