import Phaser from "phaser";
import type { World } from "@game-cv/schema";
import { MainScene } from "./mainScene.ts";
import { DialogueBox } from "./dialogueBox.ts";

declare global {
  interface Window {
    GAME_CV_WORLD?: World;
  }
}

async function loadWorld(): Promise<World> {
  // A host page can embed the world directly instead of serving it as a file.
  if (window.GAME_CV_WORLD) return window.GAME_CV_WORLD;

  const params = new URLSearchParams(window.location.search);
  const url = params.get("world") ?? "/world.json";
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load world from ${url}: ${res.status}`);
  }
  return (await res.json()) as World;
}

async function boot(): Promise<void> {
  const app = document.getElementById("app")!;
  const world = await loadWorld();

  document.title = world.title;

  const gameContainer = document.createElement("div");
  gameContainer.style.cssText = "position: relative;";
  app.appendChild(gameContainer);

  const dialogueBox = new DialogueBox(gameContainer);

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameContainer,
    width: world.map.width * world.map.tileSize,
    height: world.map.height * world.map.tileSize,
    backgroundColor: "#1a1a1a",
    physics: {
      default: "arcade",
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    scene: new MainScene(world, dialogueBox),
  });
}

boot().catch((err) => {
  const app = document.getElementById("app")!;
  app.textContent = `Could not load the game: ${(err as Error).message}`;
  app.style.color = "#fff";
  app.style.fontFamily = "system-ui, sans-serif";
  console.error(err);
});
