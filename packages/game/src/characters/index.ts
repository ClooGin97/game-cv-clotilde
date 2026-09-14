/**
 * Character sprites: preloading, animations and factory helpers.
 *
 * The sheet `public/assets/characters/characters.png` is cut from Kenney's CC0
 * "RPG Urban Pack" (see public/assets/CHARACTERS-LICENSE.md). It is 4 columns
 * by 30 rows of 16x16 frames. Each character occupies a block of 3 rows:
 *
 *   row 0: standing   (columns: left, down, up, right)
 *   row 1: walk frame A
 *   row 2: walk frame B
 *
 * so character `c` owns frames `c*12 .. c*12+11`.
 */
import Phaser from "phaser";
import type { NPC } from "@game-cv/schema";

export type Direction = "up" | "down" | "left" | "right";

export const CHARACTER_SHEET_KEY = "characters";
const CHARACTER_SHEET_URL = `${import.meta.env.BASE_URL}assets/characters/characters.png`;
const FRAME_SIZE = 16;
const FRAMES_PER_CHARACTER = 12;
const CHARACTER_COUNT = 10;
/** Source frames are 16px; scale to fill a 32px tile. Nearest-neighbour keeps pixels crisp. */
export const CHARACTER_SCALE = 2;
const WALK_FRAME_RATE = 8;

const DIRECTION_COLUMN: Record<Direction, number> = { left: 0, down: 1, up: 2, right: 3 };
const DIRECTIONS: Direction[] = ["down", "left", "right", "up"];

/** Which block of the sheet each world sprite key uses. */
const CHARACTER_INDEX: Record<string, number> = {
  player: 0, // green shirt, brown hair
  student: 1, // red top, long orange hair
  librarian: 2, // grey hair and beard, green shirt
  builder: 3, // yellow hard hat
  engineer: 5, // dark hair with orange headband, dark outfit
  // 6-9 are recoloured from the blocks above; see CHARACTERS-LICENSE.md.
  champion: 6, // gold
  researcher: 7, // academic blue
  speaker: 8, // violet
  volunteer: 9, // teal
};
/** Grey shirt, fair hair: used for any sprite key the sheet doesn't know. */
const DEFAULT_CHARACTER_INDEX = 4;

/** Depth bands so shadows sit under characters and labels sit above them. */
export const CHARACTER_DEPTH = 10;
export const CHARACTER_LABEL_DEPTH = 20;

function characterIndexFor(spriteKey: string): number {
  return CHARACTER_INDEX[spriteKey] ?? DEFAULT_CHARACTER_INDEX;
}

function standFrame(characterIndex: number, direction: Direction): number {
  return characterIndex * FRAMES_PER_CHARACTER + DIRECTION_COLUMN[direction];
}

function walkAnimationKey(characterIndex: number, direction: Direction): string {
  return `character-${characterIndex}-walk-${direction}`;
}

export function preloadCharacters(scene: Phaser.Scene): void {
  scene.load.spritesheet(CHARACTER_SHEET_KEY, CHARACTER_SHEET_URL, {
    frameWidth: FRAME_SIZE,
    frameHeight: FRAME_SIZE,
  });
}

/** Registers the walk animations for every character block. Safe to call more than once. */
export function createCharacterAnimations(scene: Phaser.Scene): void {
  for (let c = 0; c < CHARACTER_COUNT; c++) {
    for (const direction of DIRECTIONS) {
      const key = walkAnimationKey(c, direction);
      if (scene.anims.exists(key)) continue;
      const stand = standFrame(c, direction);
      const walkA = stand + 4;
      const walkB = stand + 8;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(CHARACTER_SHEET_KEY, {
          frames: [walkA, stand, walkB, stand],
        }),
        frameRate: WALK_FRAME_RATE,
        repeat: -1,
      });
    }
  }
}

/**
 * An animated person with a soft shadow underneath. Works for both the player
 * (dynamic body) and NPCs (static body); see the factory functions below.
 */
export class Character extends Phaser.Physics.Arcade.Sprite {
  readonly characterIndex: number;
  readonly shadow: Phaser.GameObjects.Ellipse;
  facing: Direction;

  constructor(scene: Phaser.Scene, x: number, y: number, spriteKey: string, facing: Direction) {
    const characterIndex = characterIndexFor(spriteKey);
    super(scene, x, y, CHARACTER_SHEET_KEY, standFrame(characterIndex, facing));
    this.characterIndex = characterIndex;
    this.facing = facing;

    this.setScale(CHARACTER_SCALE);
    this.setDepth(CHARACTER_DEPTH);

    const size = FRAME_SIZE * CHARACTER_SCALE;
    this.shadow = scene.add
      .ellipse(x, y + size * 0.42, size * 0.6, size * 0.22, 0x000000, 0.25)
      .setDepth(CHARACTER_DEPTH - 1);

    scene.add.existing(this);
  }

  /** Play the walk cycle for `direction` (no-op if already walking that way). */
  walk(direction: Direction): void {
    this.facing = direction;
    this.anims.play(walkAnimationKey(this.characterIndex, direction), true);
  }

  /** Stop walking and show the standing frame for the current facing. */
  idle(): void {
    this.anims.stop();
    this.setFrame(standFrame(this.characterIndex, this.facing));
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    // Anchor the shadow to the body (not the sprite) so the NPC idle bob doesn't move it.
    const body = this.body as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody | null;
    if (body) {
      this.shadow.setPosition(body.center.x, body.center.y + 6);
    } else {
      this.shadow.setPosition(this.x, this.y + FRAME_SIZE * CHARACTER_SCALE * 0.42);
    }
    // Characters lower on the screen draw over the ones above them.
    this.setDepth(CHARACTER_DEPTH + this.y * 0.0001);
  }

  destroy(fromScene?: boolean): void {
    this.shadow.destroy(fromScene);
    super.destroy(fromScene);
  }
}

/** Direction of travel for a velocity vector, or null when not moving. */
export function directionForVelocity(vx: number, vy: number): Direction | null {
  if (vx === 0 && vy === 0) return null;
  if (Math.abs(vx) >= Math.abs(vy)) return vx < 0 ? "left" : "right";
  return vy < 0 ? "up" : "down";
}

/**
 * The player: a dynamic Arcade body covering roughly the lower 60% of the sprite
 * so the head can overlap tiles above. Sizes/offsets are in unscaled texture pixels.
 */
export function createPlayer(scene: Phaser.Scene, x: number, y: number, spriteKey = "player"): Character {
  const player = new Character(scene, x, y, spriteKey, "down");
  scene.physics.add.existing(player);
  const body = player.body as Phaser.Physics.Arcade.Body;
  body.setSize(12, 9, false);
  body.setOffset(2, 7);
  body.setCollideWorldBounds(true);
  return player;
}

/**
 * An NPC: a static Arcade body (the player can't walk through it) plus a gentle
 * idle bob. Static body sizes/offsets are in world pixels, hence the scale.
 */
export function createNpc(scene: Phaser.Scene, npc: NPC, x: number, y: number): Character {
  const character = new Character(scene, x, y, npc.sprite, npc.facing ?? "down");
  scene.physics.add.existing(character, true);
  const body = character.body as Phaser.Physics.Arcade.StaticBody;
  body.setSize(12 * CHARACTER_SCALE, 9 * CHARACTER_SCALE, false);
  body.setOffset(2 * CHARACTER_SCALE, 7 * CHARACTER_SCALE);

  // Subtle idle bob: nudge the sprite up a pixel and back. The body stays put.
  scene.tweens.add({
    targets: character,
    y: y - 1,
    duration: 700 + Math.floor(Math.random() * 300),
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });
  return character;
}
