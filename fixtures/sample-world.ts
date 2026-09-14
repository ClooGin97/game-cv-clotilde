/**
 * A hand-written world.json that matches sample-cv.ts. This is what the Game Engine
 * develops against until the World Builder produces real output.
 *
 * The map is built with loops rather than a giant literal so it is easy to read and tweak.
 * Regenerate the JSON with `npm run fixtures`.
 */
import type { Dialogue, NPC, World } from "@game-cv/schema";

const WIDTH = 24;
const HEIGHT = 16;

// Tile ids. These are placeholders until the Art person ships a real tileset;
// the engine should render *something* distinguishable for each id.
const T = {
  EMPTY: 0,
  GRASS: 1,
  PATH: 2,
  WALL: 3,
  FLOOR: 4,
  TREE: 5,
} as const;

function grid<Cell>(fill: (x: number, y: number) => Cell): Cell[][] {
  return Array.from({ length: HEIGHT }, (_, y) => Array.from({ length: WIDTH }, (_, x) => fill(x, y)));
}

const inRect = (x: number, y: number, r: { x: number; y: number; width: number; height: number }) =>
  x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;

// Two "districts": campus on the left, office park on the right, a path between them.
const campus = { x: 1, y: 1, width: 9, height: 14 };
const office = { x: 14, y: 1, width: 9, height: 14 };
const path = { x: 10, y: 7, width: 4, height: 2 };

const ground = grid((x, y) => {
  if (inRect(x, y, path)) return T.PATH;
  if (inRect(x, y, campus)) return T.GRASS;
  if (inRect(x, y, office)) return T.FLOOR;
  return T.WALL;
});

const isBorderWall = (x: number, y: number) => ground[y][x] === T.WALL;
const collision = grid((x, y) => isBorderWall(x, y));

// A few trees on campus for flavour. They block movement.
const trees: [number, number][] = [
  [2, 2],
  [8, 3],
  [3, 12],
];
const decoration = grid<number>(() => T.EMPTY);
for (const [x, y] of trees) {
  decoration[y][x] = T.TREE;
  collision[y][x] = true;
}

function linear(speaker: string, lines: string[]): Dialogue {
  const nodes = lines.map((text, i) => ({
    id: `n${i}`,
    speaker,
    text,
    next: i + 1 < lines.length ? `n${i + 1}` : undefined,
  }));
  return { start: "n0", nodes };
}

const npcs: NPC[] = [
  {
    id: "npc-education-1",
    name: "Ada from Reed",
    sprite: "student",
    position: { x: 5, y: 5 },
    facing: "down",
    source: { section: "education", entryId: "education-1" },
    hint: "2014–2018",
    dialogue: {
      start: "intro",
      nodes: [
        {
          id: "intro",
          speaker: "Ada from Reed",
          text: "Oh hey! I'm Ada, back in my Reed College days. I studied Computer Science here from 2014 to 2018.",
          choices: [
            { text: "How did you do?", next: "grades" },
            { text: "What did you work on?", next: "thesis" },
            { text: "See you around.", next: "bye" },
          ],
        },
        {
          id: "grades",
          speaker: "Ada from Reed",
          text: "I finished with a 3.8 GPA and made Phi Beta Kappa. Lots of late nights in the library.",
          next: "intro",
        },
        {
          id: "thesis",
          speaker: "Ada from Reed",
          text: "My senior thesis was on consensus protocols in unreliable networks. Still my favourite topic.",
          next: "intro",
        },
        { id: "bye", speaker: "Ada from Reed", text: "Good luck out there!" },
      ],
    },
  },
  {
    id: "npc-experience-1",
    name: "Ada from Google",
    sprite: "engineer",
    position: { x: 17, y: 4 },
    facing: "left",
    source: { section: "experience", entryId: "experience-1" },
    hint: "2018–2022",
    dialogue: linear("Ada from Google", [
      "Hi! This is me at Google, where I was a Software Engineer from 2018 to 2022 in Seattle.",
      "I built the storage layer for an internal metrics pipeline handling two million events a second.",
      "Later I led a team of four migrating a monolith to services, and mentored six interns along the way.",
      "Mostly Go and C++, with Spanner and Kubernetes underneath.",
    ]),
  },
  {
    id: "npc-experience-2",
    name: "Ada from Tinyco",
    sprite: "engineer",
    position: { x: 19, y: 11 },
    facing: "up",
    source: { section: "experience", entryId: "experience-2" },
    hint: "2022–now",
    dialogue: linear("Ada from Tinyco", [
      "Welcome to Tinyco! I've been the Staff Engineer here since 2022. I was the first engineering hire.",
      "I designed the initial architecture and shipped the public API that over three hundred customers use.",
      "TypeScript, Postgres and AWS, if you're curious.",
    ]),
  },
];

export const sampleWorld = {
  schemaVersion: 1,
  title: "The World of Ada",
  intro: "Walk around and talk to the different Adas to learn about her career. Arrow keys to move, space to talk.",
  player: { spawn: { x: 11, y: 7 }, sprite: "player" },
  map: {
    width: WIDTH,
    height: HEIGHT,
    tileSize: 32,
    tileset: "placeholder",
    layers: [
      { name: "ground", data: ground },
      { name: "decoration", data: decoration },
    ],
    collision,
    areas: [
      { id: "area-campus", label: "Reed College", section: "education", bounds: campus, theme: "campus" },
      { id: "area-office", label: "Office Park", section: "experience", bounds: office, theme: "office" },
    ],
  },
  npcs,
  generatedBy: { tool: "hand-written@0", cvName: "Ada Example", generatedAt: "2026-09-14T00:00:00Z" },
} satisfies World;
