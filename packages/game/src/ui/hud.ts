import type { World, NPC } from "@game-cv/schema";

const AREA_BANNER_HOLD_MS = 2200;

/**
 * Heads-up display: the area-name banner and the "talked to N/M" tracker.
 *
 * MainScene calls:
 *   hud.showArea(label)   when the player walks into a different Area
 *   hud.markTalked(npc)   when a dialogue with an NPC opens
 */
export class Hud {
  private banner: HTMLDivElement;
  private bannerTimer: number | null = null;

  private counterEl: HTMLDivElement;
  private namesEl: HTMLDivElement;
  private talked = new Map<string, string>();
  private totalNpcs: number;

  constructor(layer: HTMLElement, world: World) {
    this.totalNpcs = world.npcs.length;

    // Area banner, top-centre. Slides down and fades in, then fades out after a hold.
    this.banner = document.createElement("div");
    this.banner.className = "gcv-pixel";
    this.banner.style.cssText = `
      position: absolute; top: 22px; left: 50%;
      padding: 10px 18px;
      font-size: 12px; line-height: 1; letter-spacing: 1px; white-space: nowrap;
      color: #14162b; background: #f4d35e;
      border: 3px solid #14162b; box-shadow: 0 4px 0 0 rgba(0,0,0,0.5);
      opacity: 0; transform: translate(-50%, -16px);
      transition: opacity 320ms ease, transform 320ms ease;
    `;

    // Talk tracker, top-right.
    const tracker = document.createElement("div");
    tracker.style.cssText = `
      position: absolute; top: 14px; right: 14px;
      display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
      text-align: right;
    `;
    this.counterEl = document.createElement("div");
    this.counterEl.className = "gcv-pixel";
    this.counterEl.style.cssText = `
      font-size: 9px; line-height: 1; color: #f4f4f8; padding: 7px 9px;
      background: rgba(11, 12, 22, 0.8); border: 2px solid #5b5f8f;
    `;
    this.namesEl = document.createElement("div");
    this.namesEl.style.cssText = `
      font-size: 17px; line-height: 1.05; color: #c9cbe0;
      max-width: 240px; text-shadow: 1px 1px 0 #000;
    `;
    tracker.append(this.counterEl, this.namesEl);

    layer.append(this.banner, tracker);
    this.renderTracker();
  }

  /** Show the area banner. Call when the player enters a different area. */
  showArea(label: string): void {
    if (this.bannerTimer !== null) {
      clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    this.banner.textContent = label.toUpperCase();
    // Force a reflow so re-showing while hidden still animates in.
    void this.banner.offsetWidth;
    this.banner.style.opacity = "1";
    this.banner.style.transform = "translate(-50%, 0)";
    this.bannerTimer = window.setTimeout(() => {
      this.banner.style.opacity = "0";
      this.banner.style.transform = "translate(-50%, -16px)";
      this.bannerTimer = null;
    }, AREA_BANNER_HOLD_MS);
  }

  /** Record that the player has spoken to this NPC (idempotent, keyed by npc.id). */
  markTalked(npc: NPC): void {
    if (this.talked.has(npc.id)) return;
    this.talked.set(npc.id, npc.name);
    this.renderTracker();
    this.counterEl.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
      { duration: 220, easing: "steps(3)" }
    );
  }

  get talkedCount(): number {
    return this.talked.size;
  }

  private renderTracker(): void {
    const n = this.talked.size;
    const done = this.totalNpcs > 0 && n >= this.totalNpcs;
    this.counterEl.textContent = `TALKED TO ${n}/${this.totalNpcs}${done ? " ★" : ""}`;
    this.counterEl.style.borderColor = done ? "#f4d35e" : "#5b5f8f";
    this.namesEl.textContent = [...this.talked.values()].join(" · ");
  }
}
