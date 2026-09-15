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
  const url = params.get("world") ?? `${import.meta.env.BASE_URL}world.json`;

  // The upload page hands over a freshly generated world through localStorage (same origin).
  if (url === "local") {
    const stored = localStorage.getItem("gameCvWorld");
    if (!stored) throw new Error("No generated world found. Upload a CV first.");
    return JSON.parse(stored) as World;
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load world from ${url}: ${res.status}`);
  }
  return (await res.json()) as World;
}

async function boot(): Promise<void> {
  const app = document.getElementById("app")!;
  const hostProvidedWorld = Boolean(window.GAME_CV_WORLD);
  const world = await loadWorld();

  // A host page embedding the game owns its own title; only name the tab when the game is
  // the whole page.
  if (!hostProvidedWorld) document.title = world.title;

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
  addFullscreenButton(gameContainer);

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

/**
 * A fullscreen toggle in the corner of the game (also on the F key). The container itself goes
 * fullscreen so the DOM UI layer comes along; a style rule keeps it 16:9 inside the screen so
 * Phaser's FIT scaling and the UI layer stay aligned (the rest of the screen is the backdrop).
 */
function addFullscreenButton(container: HTMLElement): void {
  container.id = container.id || "game-cv";
  const style = document.createElement("style");
  style.textContent = `
    #${container.id}:fullscreen {
      width: min(100vw, calc(100vh * ${UI_WIDTH} / ${UI_HEIGHT})) !important;
      height: auto !important;
      max-width: none !important;
      aspect-ratio: ${UI_WIDTH} / ${UI_HEIGHT} !important;
    }
    #${container.id}::backdrop { background: #000; }
    .game-cv-fullscreen {
      position: absolute; top: 8px; right: 8px; z-index: 50;
      font: 10px "Press Start 2P", "VT323", monospace;
      color: #f4d35e; background: rgba(11, 12, 22, 0.85);
      border: 2px solid #f4d35e; border-radius: 4px; padding: 6px 8px;
      cursor: pointer; opacity: 0.7; transition: opacity .15s;
    }
    .game-cv-fullscreen:hover { opacity: 1; }
  `;
  document.head.appendChild(style);

  const button = document.createElement("button");
  button.className = "game-cv-fullscreen";
  button.type = "button";
  const render = () => {
    const on = document.fullscreenElement === container;
    button.textContent = on ? "EXIT [F]" : "FULLSCREEN [F]";
    button.title = on ? "Exit fullscreen" : "Play fullscreen";
  };
  const toggle = () => {
    if (document.fullscreenElement === container) void document.exitFullscreen();
    else void container.requestFullscreen().catch(() => {});
    button.blur();
  };
  button.addEventListener("click", toggle);
  window.addEventListener("keydown", (e) => {
    if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey) toggle();
  });
  document.addEventListener("fullscreenchange", render);
  render();
  container.appendChild(button);
}

boot().catch((err) => {
  const app = document.getElementById("app")!;
  app.textContent = `Could not load the game: ${(err as Error).message}`;
  app.style.color = "#fff";
  app.style.fontFamily = "system-ui, sans-serif";
  console.error(err);
});
