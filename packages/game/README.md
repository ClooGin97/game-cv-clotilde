# @game-cv/game — Role 3: **Game Engine**

**Input:** `world.json` (see `World` in `@game-cv/schema`). **Output:** a playable 2D top-down
game in the browser that can be embedded in a personal website.

You are the thing people actually see. Develop against
[`fixtures/sample-world.json`](../../fixtures/sample-world.json) — it has a 24×16 map, two
areas, three NPCs, one branching dialogue and two linear ones. If it plays, everything the
World Builder produces will play.

## Recommended stack

- **Vite + TypeScript** for the app, **Phaser 3** for the engine. Phaser has tilemaps,
  arcade physics for collision and sprite animation out of the box, and thousands of
  top-down tutorials. (Kaplay or plain canvas are fine too if you know them better.)
- Set it up in this directory:
  ```bash
  cd packages/game
  npm create vite@latest . -- --template vanilla-ts
  npm i phaser
  ```

## Suggested plan

1. Load `world.json` (fetch from a URL passed via query string or a `<script>`-configured global)
   and render the `ground` layer. Until the tileset exists, colour tiles by id.
2. Player sprite, arrow-key / WASD movement, collision from `map.collision`.
3. NPCs at their tile positions with `hint` text above them. Press space/enter when adjacent
   to open dialogue.
4. Dialogue box: shows `speaker` + `text`, renders `choices` as a menu, follows `next`.
5. Area labels when the player walks into an `Area`.
6. Embed story: `dist/` is static, so a personal site does
   `<iframe src=".../index.html?world=world.json">` or a `<div id="game-cv">` + script tag.

## Stretch

- Sprite animation (walking), camera follow, a minimap, mobile touch controls.
- A "visited" checklist so the player knows how many NPCs are left.

## Definition of done for the demo

Open the page, walk from the spawn point to every NPC in the sample world, read every line of
dialogue, and never get stuck in a wall. Works when embedded in an iframe on a plain HTML page.
