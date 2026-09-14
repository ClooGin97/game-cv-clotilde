# @game-cv/schema

The shared contract. Two documents flow through the pipeline:

```
resume.pdf  --[parser]-->  cv.json  --[worldgen]-->  world.json  --[game]-->  playable world
```

- [`src/cv.ts`](src/cv.ts) — `CV`: the uniform, parsed CV. Owned jointly by **Parser** and **World Builder**.
- [`src/world.ts`](src/world.ts) — `World`: map + NPCs + dialogue. Owned jointly by **World Builder** and **Game Engine**.

Hand-written examples of both live in [`/fixtures`](../../fixtures). They are type-checked, so if you
change a type you must update the fixture (that is the point: the fixtures are what the downstream
person builds against before the upstream is done).

## Changing the schema

At a hackathon nobody has time for a process, so just do this:

1. Change the type and the fixture in the same commit.
2. Tell the person on the other side of the contract in chat before you push.
3. Prefer **adding optional fields** over renaming or removing. Removing breaks someone's day.

Run `npm run typecheck` from the repo root before pushing.
