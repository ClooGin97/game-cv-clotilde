# Fixtures

Hand-written examples of the two documents in the pipeline, for a fictional person named Ada Example.

| File | What it is | Who builds against it |
|---|---|---|
| `sample-cv.ts` / `.json` | A parsed CV | World Builder |
| `sample-world.ts` / `.json` | A generated world matching that CV | Game Engine |

The `.ts` files are the source of truth (they are type-checked against `@game-cv/schema`).
The `.json` files are generated from them:

```bash
npm run fixtures
```

Commit both. If you change a type in the schema, fix the fixture in the same commit.
