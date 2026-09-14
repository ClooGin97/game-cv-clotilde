# @game-cv/cli — Role 4: **Pipeline, Art & Demo**

**Input:** everyone else's work. **Output:** the demo — a real resume turned into a game, hosted
somewhere, embedded in a page, with art that doesn't look like coloured rectangles.

This role is the glue and the polish. It is also the only role that is *not* blocked by
anything early on, because the art, the deploy, and the sample resumes can all start immediately.

## Owns

- **This CLI**: `game-cv build resume.pdf` runs parser → worldgen → bundles the game with
  `world.json` into a static folder. Stub in [`src/index.ts`](src/index.ts).
- **`/assets`**: the tileset and sprite sheet the game uses. The sprite keys the World Builder
  emits (`player`, `student`, `engineer`, …) and tile ids (see `fixtures/sample-world.ts`) must
  exist here. Free top-down packs (Kenney, OpenGameArt, itch.io CC0) are fine — record the licence.
- **Sample resumes** in `/samples`: three or four real-looking PDFs with different layouts for
  the Parser to test against (get consent, or make them up).
- **Deploy**: GitHub Pages / Vercel / Netlify for the built game, plus a demo personal-site page
  that embeds it. A one-liner in the root README showing how anyone embeds theirs.
- **The demo itself**: script, screenshots/GIF for the README, the pitch.

## Suggested plan

1. Find the tileset + sprites, put them in `/assets` with a `LICENSE.md`, agree keys with the
   World Builder and Game Engine (first hour — this unblocks the engine looking good).
2. Gather sample resumes.
3. Set up the deploy from `main` so there is always a live URL.
4. Wire the CLI once the parser and worldgen stubs are real.
5. Demo page + README GIF.

## Definition of done for the demo

Someone hands you a PDF; a few minutes later there is a URL where you can walk around their career.
