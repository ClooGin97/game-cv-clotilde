import type { World } from "@game-cv/schema";

const FADE_MS = 700;

/**
 * Full-viewport title card: world title, intro, "press any key".
 * Resolves as soon as the player presses a key or clicks; the card then fades out
 * on its own, so the caller can start the game underneath the fade.
 */
export function showTitleCard(layer: HTMLElement, world: World): Promise<void> {
  const card = document.createElement("div");
  card.style.cssText = `
    position: absolute; inset: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 28px; padding: 48px 80px; text-align: center;
    background: radial-gradient(ellipse at 50% 40%, #1c1f3d 0%, #0b0c16 70%), #0b0c16;
    pointer-events: auto;
    transition: opacity ${FADE_MS}ms ease;
    opacity: 1;
  `;

  // Subtle grid texture so the dark card reads as a deliberate screen, not a blank page.
  const texture = document.createElement("div");
  texture.style.cssText = `
    position: absolute; inset: 0; pointer-events: none;
    background-image:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 32px 32px;
  `;

  const title = document.createElement("h1");
  title.className = "gcv-pixel";
  title.textContent = world.title;
  title.style.cssText = `
    position: relative; margin: 0; font-size: 30px; line-height: 1.5; color: #f4d35e;
    text-shadow: 4px 4px 0 #2b1d06, 0 0 24px rgba(244,211,94,0.35);
    max-width: 800px;
  `;

  const intro = document.createElement("p");
  intro.textContent = world.intro ?? "";
  intro.style.cssText = `
    position: relative; margin: 0; font-size: 27px; line-height: 1.2; max-width: 620px; color: #d8d9e6;
  `;

  const prompt = document.createElement("div");
  prompt.className = "gcv-pixel gcv-blink";
  prompt.textContent = "PRESS ANY KEY TO START";
  prompt.style.cssText = "position: relative; margin-top: 20px; font-size: 12px; color: #ffffff; letter-spacing: 1px;";

  const controls = document.createElement("div");
  controls.className = "gcv-pixel";
  controls.textContent = "ARROWS / WASD  MOVE     SPACE  TALK";
  controls.style.cssText = "position: absolute; bottom: 22px; font-size: 8px; color: #6f7399; white-space: pre;";

  card.append(texture, title, intro, prompt, controls);
  layer.appendChild(card);

  return new Promise((resolve) => {
    let done = false;
    const dismiss = (): void => {
      if (done) return;
      done = true;
      window.removeEventListener("keydown", dismiss);
      card.removeEventListener("pointerdown", dismiss);
      card.style.opacity = "0";
      card.style.pointerEvents = "none";
      setTimeout(() => card.remove(), FADE_MS + 50);
      resolve();
    };
    window.addEventListener("keydown", dismiss);
    card.addEventListener("pointerdown", dismiss);
  });
}
