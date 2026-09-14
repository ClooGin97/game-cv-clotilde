import Phaser from "phaser";
import type { World } from "@game-cv/schema";
import { MainScene } from "./mainScene.ts";
import { DialogueBox } from "./dialogueBox.ts";
import { createUiLayer, waitForFonts, UI_WIDTH, UI_HEIGHT } from "./ui/layer.ts";
import { addVignette } from "./ui/vignette.ts";
import { Hud } from "./ui/hud.ts";
import { showTitleCard } from "./ui/titleCard.ts";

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

  // The game container keeps a fixed 16:9 shape and fills whatever width the host
  // page gives it (a full iframe, or a div on a personal site). Phaser fits the
  // 960x540 viewport into it; the DOM UI layer scales to match.
  const gameContainer = document.createElement("div");
  gameContainer.style.cssText = `
    position: relative;
    width: 100%;
    max-width: ${UI_WIDTH}px;
    aspect-ratio: ${UI_WIDTH} / ${UI_HEIGHT};
    margin: 0 auto;
    background: #0b0c16;
    overflow: hidden;
  `;
  app.appendChild(gameContainer);

  const layer = createUiLayer(gameContainer);
  addVignette(layer);
  const hud = new Hud(layer, world);
  const dialogueBox = new DialogueBox(layer);

  const fontsReady = waitForFonts();
  await showTitleCard(layer, world);
  await fontsReady;

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameContainer,
    width: UI_WIDTH,
    height: UI_HEIGHT,
    backgroundColor: "#0b0c16",
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    scene: new MainScene(world, dialogueBox, hud),
  });
}

boot().catch((err) => {
  const app = document.getElementById("app")!;
  app.textContent = `Could not load the game: ${(err as Error).message}`;
  app.style.color = "#fff";
  app.style.fontFamily = "system-ui, sans-serif";
  console.error(err);
});
