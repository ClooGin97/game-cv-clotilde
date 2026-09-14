import Phaser from "phaser";
import type { World, NPC } from "@game-cv/schema";
import { DialogueBox } from "./dialogueBox.ts";
import type { Hud } from "./ui/hud.ts";
import { PIXEL_FONT } from "./ui/layer.ts";
import {
  Character,
  CHARACTER_LABEL_DEPTH,
  createCharacterAnimations,
  createNpc,
  createPlayer,
  directionForVelocity,
  preloadCharacters,
} from "./characters/index.ts";

// Placeholder colours per tile id, until a real tileset exists.
// 0 = empty (rendered as nothing).
const TILE_COLORS: Record<number, number> = {
  1: 0x6ab150, // grass
  2: 0x8a5a3b, // dirt path / rail
  3: 0x3b6ea5, // water / border
  4: 0x9aa0a6, // pavement
  5: 0xb08d57, // building floor
  // 10+ are the generated train stops, one id per theme. See assets/README.md.
  10: 0xe8d8a0, // beach — education
  11: 0x7d8f69, // mountain — experience
  12: 0xa9a4b8, // capital city — projects
  13: 0x8cc46a, // park — skills
  14: 0xc2b8a3, // monument — awards
  15: 0xb8a6c9, // library — publications
  16: 0xd79b6a, // amphitheatre — talks
  17: 0x9ec7a8, // village — volunteering
};
const DEFAULT_TILE_COLOR = 0x444444;

const PLAYER_SPEED = 140;
const TALK_DISTANCE_TILES = 1.5;
// 960x540 viewport at zoom 2 shows 15 x 8.4 tiles of 32px, which reads well for a top-down RPG.
const CAMERA_ZOOM = 2;

export class MainScene extends Phaser.Scene {
  private world!: World;
  private dialogueBox!: DialogueBox;
  private hud!: Hud;

  private player!: Character;
  private playerLabel!: Phaser.GameObjects.Text;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key };
  private collisionGroup!: Phaser.Physics.Arcade.StaticGroup;

  private npcSprites: { npc: NPC; sprite: Character; hintText: Phaser.GameObjects.Text }[] = [];
  private npcGroup!: Phaser.Physics.Arcade.StaticGroup;
  private promptText!: Phaser.GameObjects.Text;
  private currentAreaId: string | null = null;
  private nearbyNpc: NPC | null = null;

  constructor(world: World, dialogueBox: DialogueBox, hud: Hud) {
    super("MainScene");
    this.world = world;
    this.dialogueBox = dialogueBox;
    this.hud = hud;
  }

  preload(): void {
    preloadCharacters(this);
  }

  create(): void {
    const { map } = this.world;
    createCharacterAnimations(this);
    const tileSize = map.tileSize;

    // Draw tile layers as coloured rectangles (no tileset image yet).
    for (const layer of map.layers) {
      for (let y = 0; y < layer.data.length; y++) {
        const row = layer.data[y];
        for (let x = 0; x < row.length; x++) {
          const id = row[x];
          if (id === 0) continue;
          const color = TILE_COLORS[id] ?? DEFAULT_TILE_COLOR;
          const alpha = layer.name === "ground" ? 1 : 0.6;
          this.add
            .rectangle(x * tileSize, y * tileSize, tileSize, tileSize, color, alpha)
            .setOrigin(0, 0)
            .setStrokeStyle(1, 0x000000, 0.08);
        }
      }
    }

    // Area labels are shown by the DOM HUD banner (see update()), not drawn permanently.

    // Invisible static colliders, one per solid tile.
    this.collisionGroup = this.physics.add.staticGroup();
    for (let y = 0; y < map.collision.length; y++) {
      const row = map.collision[y];
      for (let x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        const rect = this.add.rectangle(
          x * tileSize + tileSize / 2,
          y * tileSize + tileSize / 2,
          tileSize,
          tileSize
        );
        rect.setVisible(false);
        this.physics.add.existing(rect, true);
        this.collisionGroup.add(rect);
      }
    }

    // Player.
    const spawnX = this.world.player.spawn.x * tileSize + tileSize / 2;
    const spawnY = this.world.player.spawn.y * tileSize + tileSize / 2;
    this.player = createPlayer(this, spawnX, spawnY, this.world.player.sprite);
    this.playerLabel = this.add
      .text(spawnX, spawnY - tileSize * 0.7, "you", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(CHARACTER_LABEL_DEPTH);

    this.physics.add.collider(this.player, this.collisionGroup);

    // NPCs: animated sprites with static bodies so the player can't walk through them.
    this.npcGroup = this.physics.add.staticGroup();
    for (const npc of this.world.npcs) {
      const npcX = npc.position.x * tileSize + tileSize / 2;
      const npcY = npc.position.y * tileSize + tileSize / 2;
      const sprite = createNpc(this, npc, npcX, npcY);
      this.npcGroup.add(sprite);
      const hintText = this.add
        .text(npcX, npcY - tileSize * 0.7, npc.hint ?? "", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "11px",
          color: "#ffffff",
          backgroundColor: "#00000099",
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(CHARACTER_LABEL_DEPTH);
      this.npcSprites.push({ npc, sprite, hintText });
    }
    this.physics.add.collider(this.player, this.npcGroup);

    // "Press SPACE to talk" prompt: world-space text in the pixel font (rendered at
    // 8px and scaled up by the camera zoom so it stays crisp and chunky).
    this.promptText = this.add
      .text(0, 0, "SPACE  TALK", {
        fontFamily: PIXEL_FONT,
        fontSize: "8px",
        color: "#14162b",
        backgroundColor: "#f4d35e",
        padding: { x: 5, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(900)
      .setVisible(false);

    // Input.
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      up: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    this.input.keyboard!.on("keydown", (event: KeyboardEvent) => {
      if (this.dialogueBox.isOpen) {
        this.dialogueBox.handleKey(event.key);
        return;
      }
      if ((event.key === " " || event.key === "Enter") && this.nearbyNpc) {
        this.hud.markTalked(this.nearbyNpc);
        this.dialogueBox.open(this.nearbyNpc.dialogue, () => {
          this.promptText.setVisible(false);
        });
      }
    });

    // World bounds match the map size; the camera is zoomed in and follows the player.
    this.physics.world.setBounds(0, 0, map.width * tileSize, map.height * tileSize);
    const camera = this.cameras.main;
    camera.setBounds(0, 0, map.width * tileSize, map.height * tileSize);
    camera.setZoom(CAMERA_ZOOM);
    camera.startFollow(this.player, true, 0.12, 0.12);
    camera.fadeIn(700, 11, 12, 22);
  }

  update(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (this.dialogueBox.isOpen) {
      body.setVelocity(0, 0);
      this.player.idle();
      this.promptText.setVisible(false);
      this.playerLabel.setPosition(this.player.x, this.player.y - this.world.map.tileSize * 0.7);
      return;
    }

    let vx = 0;
    let vy = 0;
    if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

    const len = Math.hypot(vx, vy) || 1;
    body.setVelocity((vx / len) * PLAYER_SPEED, (vy / len) * PLAYER_SPEED);
    const direction = directionForVelocity(vx, vy);
    if (direction) {
      this.player.walk(direction);
    } else {
      this.player.idle();
    }
    this.playerLabel.setPosition(this.player.x, this.player.y - this.world.map.tileSize * 0.7);

    // Find nearest NPC within talk distance.
    const tileSize = this.world.map.tileSize;
    let nearest: NPC | null = null;
    let nearestDist = Infinity;
    for (const { npc, sprite, hintText } of this.npcSprites) {
      const npcX = npc.position.x * tileSize + tileSize / 2;
      const npcY = npc.position.y * tileSize + tileSize / 2;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, npcX, npcY);
      hintText.setPosition(sprite.x, sprite.y - tileSize * 0.7).setVisible(Boolean(npc.hint) && dist < tileSize * 4);
      if (dist < tileSize * TALK_DISTANCE_TILES && dist < nearestDist) {
        nearest = npc;
        nearestDist = dist;
      }
    }
    this.nearbyNpc = nearest;
    if (nearest) {
      const npcX = nearest.position.x * tileSize + tileSize / 2;
      const npcY = nearest.position.y * tileSize + tileSize / 2;
      this.promptText.setPosition(npcX, npcY - tileSize * 1.6).setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }

    // Area label when the player is inside an Area's bounds.
    const playerTileX = this.player.x / tileSize;
    const playerTileY = this.player.y / tileSize;
    const area = this.world.map.areas.find(
      (a) =>
        playerTileX >= a.bounds.x &&
        playerTileX < a.bounds.x + a.bounds.width &&
        playerTileY >= a.bounds.y &&
        playerTileY < a.bounds.y + a.bounds.height
    );
    const areaId = area?.id ?? null;
    if (areaId !== this.currentAreaId) {
      this.currentAreaId = areaId;
      if (area) this.hud.showArea(area.label);
    }
  }
}
