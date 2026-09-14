/** A soft dark vignette around the edges of the viewport. Purely cosmetic. */
export function addVignette(layer: HTMLElement): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText = `
    position: absolute; inset: 0;
    pointer-events: none;
    background:
      radial-gradient(ellipse 78% 72% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%),
      linear-gradient(to bottom, rgba(0,0,0,0.18), rgba(0,0,0,0) 12%, rgba(0,0,0,0) 88%, rgba(0,0,0,0.25));
  `;
  layer.appendChild(el);
  return el;
}
