/**
 * The DOM UI layer that sits on top of the Phaser canvas.
 *
 * The game renders into a fixed 960x540 viewport that Phaser scales to fit its parent
 * element (Scale.FIT + CENTER_BOTH). Every DOM overlay (dialogue, HUD, title card) is
 * placed inside one absolutely-positioned 960x540 div that we scale with the same
 * factor, so overlay code can use plain pixel coordinates in "viewport space" and
 * still line up with the canvas at any embed size.
 */

export const UI_WIDTH = 960;
export const UI_HEIGHT = 540;

const FONT_LINK_HREF =
  "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap";

export const PIXEL_FONT = '"Press Start 2P", "Courier New", monospace';
export const BODY_FONT = '"VT323", "Courier New", monospace';

const SHARED_CSS = `
.gcv-layer {
  position: absolute;
  left: 0;
  top: 0;
  width: ${UI_WIDTH}px;
  height: ${UI_HEIGHT}px;
  transform-origin: 0 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 10;
  color: #f4f4f8;
  font-family: ${BODY_FONT};
  user-select: none;
  -webkit-user-select: none;
}
.gcv-layer * { box-sizing: border-box; }
.gcv-pixel { font-family: ${PIXEL_FONT}; }
@keyframes gcv-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes gcv-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(3px); } }
.gcv-blink { animation: gcv-blink 0.9s steps(1) infinite; }
.gcv-bob { animation: gcv-bob 0.6s steps(2) infinite; }
.gcv-panel {
  background: #14162b;
  border: 4px solid #f0f0f4;
  outline: 4px solid #14162b;
  box-shadow: inset 0 0 0 4px #14162b, inset 0 0 0 7px #5b5f8f, 0 6px 0 0 rgba(0,0,0,0.45);
}
`;

let stylesInjected = false;

/** Adds the shared stylesheet and the Google Fonts link once per document. */
export function ensureUiStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;

  // index.html already links the fonts; this covers hosts that embed only the script.
  if (!document.querySelector(`link[href="${FONT_LINK_HREF}"]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_LINK_HREF;
    document.head.appendChild(link);
  }

  const style = document.createElement("style");
  style.textContent = SHARED_CSS;
  document.head.appendChild(style);
}

/** Resolves when the pixel fonts are usable (or after a short timeout, so a slow CDN never blocks the game). */
export async function waitForFonts(timeoutMs = 2000): Promise<void> {
  if (!("fonts" in document)) return;
  const loads = [document.fonts.load('10px "Press Start 2P"'), document.fonts.load('20px "VT323"')];
  await Promise.race([Promise.all(loads), new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
}

/**
 * Creates the scaled overlay layer inside `container` (the Phaser parent element).
 * The layer follows the container's size via ResizeObserver.
 */
export function createUiLayer(container: HTMLElement): HTMLDivElement {
  ensureUiStyles();

  const layer = document.createElement("div");
  layer.className = "gcv-layer";
  container.appendChild(layer);

  const fit = (): void => {
    const cw = container.clientWidth || UI_WIDTH;
    const ch = container.clientHeight || UI_HEIGHT;
    const scale = Math.min(cw / UI_WIDTH, ch / UI_HEIGHT);
    const left = (cw - UI_WIDTH * scale) / 2;
    const top = (ch - UI_HEIGHT * scale) / 2;
    layer.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  };
  fit();

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(fit).observe(container);
  } else {
    window.addEventListener("resize", fit);
  }

  return layer;
}
