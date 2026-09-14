/**
 * Tests for generateWorld. Uses Node's built-in test runner and the shared CV
 * fixture, so `node --test` works with no dependencies installed.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { CV } from "@game-cv/schema";
import { sampleCv } from "../../../fixtures/sample-cv.ts";
import { generateWorld } from "../src/index.ts";
import { UNPLACED } from "../src/modules/types.ts";

test("places every NPC inside its own stop, on a walkable tile", () => {
  const world = generateWorld(sampleCv);

  for (const npc of world.npcs) {
    const area = world.map.areas.find((a) => a.section === npc.source.section);
    assert.ok(area, `${npc.name} has no stop for section ${npc.source.section}`);

    const { x, y } = npc.position;
    assert.notDeepEqual(npc.position, UNPLACED, `${npc.name} was never placed`);
    assert.ok(
      x >= area.bounds.x && x < area.bounds.x + area.bounds.width &&
        y >= area.bounds.y && y < area.bounds.y + area.bounds.height,
      `${npc.name} stands outside ${area.label}`,
    );
    assert.equal(world.map.collision[y][x], false, `${npc.name} stands inside a wall`);
  }
});

test("connects every NPC to the spawn point on foot", () => {
  const world = generateWorld(sampleCv);
  const walkable = floodFill(world);

  assert.ok(walkable(world.player.spawn.x, world.player.spawn.y), "the player spawns inside a wall");
  for (const npc of world.npcs) {
    assert.ok(walkable(npc.position.x, npc.position.y), `${npc.name} cannot be reached from the spawn point`);
  }
});

test("produces dialogue graphs with no dangling links", () => {
  const world = generateWorld(sampleCv);

  for (const npc of world.npcs) {
    const ids = new Set(npc.dialogue.nodes.map((node) => node.id));
    assert.ok(ids.has(npc.dialogue.start), `${npc.name} starts at a missing node`);
    assert.equal(ids.size, npc.dialogue.nodes.length, `${npc.name} has duplicate node ids`);

    for (const node of npc.dialogue.nodes) {
      if (node.next !== undefined) {
        assert.ok(ids.has(node.next), `${npc.name}: node ${node.id} points at missing node ${node.next}`);
      }
      for (const choice of node.choices ?? []) {
        assert.ok(ids.has(choice.next), `${npc.name}: choice "${choice.text}" points at missing node ${choice.next}`);
      }
      assert.ok(node.text.length > 0, `${npc.name}: node ${node.id} has no text`);
    }
  }
});

test("traces every NPC back to a real CV entry", () => {
  const world = generateWorld(sampleCv);

  for (const npc of world.npcs) {
    const ids = entryIds(sampleCv, npc.source.section);
    assert.ok(ids.has(npc.source.entryId), `${npc.name} cites unknown entry ${npc.source.entryId}`);
  }
});

test("is deterministic apart from the generated-at timestamp", () => {
  const { generatedBy: _first, ...a } = generateWorld(sampleCv);
  const { generatedBy: _second, ...b } = generateWorld(sampleCv);

  assert.deepEqual(a, b);
});

test("gives a stop only to sections that produced NPCs", () => {
  const world = generateWorld({ ...sampleCv, experience: [], projects: [], awards: [] });
  const sections = world.map.areas.map((area) => area.section);

  assert.deepEqual(sections, ["education", "skills"]);
  assert.ok(world.npcs.every((npc) => npc.source.section === "education" || npc.source.section === "skills"));
});

test("puts every populated CV section into the world", () => {
  // Guards against a section being added to the CV schema with no module to render it:
  // entries would otherwise be parsed and then silently dropped on the way to the game.
  for (const cv of [sampleCv, ...realSamples()]) {
    const world = generateWorld(cv);
    const rendered = new Set(world.npcs.map((npc) => npc.source.section));

    for (const section of POPULATED_SECTIONS) {
      const entries = cv[section];
      if (!entries?.length) continue;
      assert.ok(
        rendered.has(section),
        `${cv.meta.name}: ${entries.length} ${section} entr${entries.length === 1 ? "y" : "ies"} never reach the game`,
      );
    }
  }
});

test("gives a section the same ground tile id whichever other sections exist", () => {
  const full = groundTilesBySection(generateWorld(sampleCv));
  const sparse = groundTilesBySection(generateWorld({ ...sampleCv, education: [], projects: [] }));

  assert.ok(sparse.size > 0, "the sparse CV produced no stops to compare");
  for (const [section, tile] of sparse) {
    assert.equal(typeof tile, "number", `${section} has a non-numeric ground tile id`);
    assert.equal(tile, full.get(section), `${section} changed tile id when other sections dropped out`);
  }
});

test("still produces a walkable world for a CV with nothing in it", () => {
  const world = generateWorld({ ...sampleCv, education: [], experience: [], projects: [], skills: [], awards: [] });

  assert.deepEqual(world.npcs, []);
  assert.deepEqual(world.map.areas, []);
  assert.equal(world.map.collision[world.player.spawn.y][world.player.spawn.x], false);
});

test("emits layers and collision at the declared map size", () => {
  const { map } = generateWorld(sampleCv);

  assert.ok(map.layers.length > 0);
  for (const layer of map.layers) {
    assert.equal(layer.data.length, map.height, `layer ${layer.name} has the wrong number of rows`);
    for (const row of layer.data) {
      assert.equal(row.length, map.width, `layer ${layer.name} has a row of the wrong width`);
    }
  }

  assert.equal(map.collision.length, map.height);
  for (const row of map.collision) assert.equal(row.length, map.width);
});

/** Every CV section that holds a list of entries an NPC could be built from. */
const POPULATED_SECTIONS = [
  "education",
  "experience",
  "projects",
  "skills",
  "awards",
  "publications",
  "talks",
  "volunteering",
] as const satisfies readonly (keyof CV)[];

/**
 * The real parsed CVs in samples/, which exercise sections the fixture leaves empty.
 * samples/ also holds non-CV JSON (the dialogue cache), so match on shape, not filename.
 */
function realSamples(): CV[] {
  const dir = new URL("../../../samples/", import.meta.url);
  const cvs = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(new URL(file, dir), "utf8")) as CV)
    .filter((doc) => doc?.schemaVersion === 1 && typeof doc?.meta?.name === "string");

  assert.ok(cvs.length > 0, "no sample CVs found — this test would silently check nothing");
  return cvs;
}

/** Marks every tile the player can walk to from the spawn point. */
function floodFill(world: ReturnType<typeof generateWorld>): (x: number, y: number) => boolean {
  const { width, height, collision } = world.map;
  const seen = Array.from({ length: height }, () => new Array<boolean>(width).fill(false));
  const queue = [world.player.spawn];
  seen[world.player.spawn.y][world.player.spawn.x] = true;

  while (queue.length > 0) {
    const { x, y } = queue.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (seen[ny][nx] || collision[ny][nx]) continue;
      seen[ny][nx] = true;
      queue.push({ x: nx, y: ny });
    }
  }

  return (x, y) => seen[y]?.[x] === true;
}

/** The ground tile id each stop is painted with, keyed by CV section. */
function groundTilesBySection(world: ReturnType<typeof generateWorld>): Map<string, number> {
  const ground = world.map.layers.find((layer) => layer.name === "ground");
  assert.ok(ground, "world has no ground layer");

  return new Map(
    world.map.areas.map((area) => [area.section ?? area.id, ground.data[area.bounds.y][area.bounds.x]]),
  );
}

function entryIds(cv: CV, section: string): Set<string> {
  switch (section) {
    case "education": return new Set(cv.education.map((entry) => entry.id));
    case "experience": return new Set(cv.experience.map((entry) => entry.id));
    case "projects": return new Set(cv.projects.map((entry) => entry.id));
    case "skills": return new Set(cv.skills.map((entry) => entry.id));
    case "awards": return new Set((cv.awards ?? []).map((entry) => entry.id));
    default: return new Set();
  }
}
