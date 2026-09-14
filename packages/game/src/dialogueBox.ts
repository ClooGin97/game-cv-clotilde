import type { Dialogue, DialogueNode } from "@game-cv/schema";

/**
 * A plain DOM overlay for dialogue, positioned on top of the Phaser canvas.
 * DOM text is easier to wrap/style than Phaser text objects, and it's fine
 * for a turn-based dialogue box that pauses gameplay.
 */
export class DialogueBox {
  private root: HTMLDivElement;
  private speakerEl: HTMLDivElement;
  private textEl: HTMLDivElement;
  private choicesEl: HTMLDivElement;
  private hintEl: HTMLDivElement;

  private dialogue: Dialogue | null = null;
  private currentNode: DialogueNode | null = null;
  private onClose: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.root = document.createElement("div");
    this.root.style.cssText = `
      position: absolute;
      left: 0; right: 0; bottom: 0;
      margin: 16px;
      padding: 14px 18px;
      background: rgba(15, 15, 25, 0.92);
      border: 2px solid #f4d35e;
      border-radius: 8px;
      color: #fff;
      font-family: system-ui, sans-serif;
      font-size: 16px;
      line-height: 1.4;
      display: none;
      max-width: calc(100% - 32px);
      box-sizing: border-box;
      pointer-events: none;
    `;

    this.speakerEl = document.createElement("div");
    this.speakerEl.style.cssText = "font-weight: 700; color: #f4d35e; margin-bottom: 4px;";

    this.textEl = document.createElement("div");

    this.choicesEl = document.createElement("div");
    this.choicesEl.style.cssText = "margin-top: 8px; display: flex; flex-direction: column; gap: 2px;";

    this.hintEl = document.createElement("div");
    this.hintEl.style.cssText = "margin-top: 8px; font-size: 12px; opacity: 0.7;";

    this.root.append(this.speakerEl, this.textEl, this.choicesEl, this.hintEl);
    container.appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.dialogue !== null;
  }

  open(dialogue: Dialogue, onClose: () => void): void {
    this.dialogue = dialogue;
    this.onClose = onClose;
    this.root.style.display = "block";
    this.showNode(dialogue.start);
  }

  private showNode(nodeId: string): void {
    if (!this.dialogue) return;
    const node = this.dialogue.nodes.find((n) => n.id === nodeId);
    if (!node) {
      this.close();
      return;
    }
    this.currentNode = node;
    this.speakerEl.textContent = node.speaker ?? "";
    this.speakerEl.style.display = node.speaker ? "block" : "none";
    this.textEl.textContent = node.text;
    this.choicesEl.innerHTML = "";

    if (node.choices && node.choices.length > 0) {
      node.choices.forEach((choice, i) => {
        const line = document.createElement("div");
        line.textContent = `${i + 1}. ${choice.text}`;
        this.choicesEl.appendChild(line);
      });
      this.hintEl.textContent = "Press a number key to choose";
    } else if (node.next) {
      this.hintEl.textContent = "Press SPACE to continue";
    } else {
      this.hintEl.textContent = "Press SPACE to close";
    }
  }

  /** Call on every keydown while the box is open. Returns true if it handled the key. */
  handleKey(key: string): boolean {
    if (!this.isOpen || !this.currentNode) return false;

    const node = this.currentNode;
    if (node.choices && node.choices.length > 0) {
      const index = Number(key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < node.choices.length) {
        this.showNode(node.choices[index].next);
      }
      return true;
    }

    if (key === " " || key === "Enter") {
      if (node.next) {
        this.showNode(node.next);
      } else {
        this.close();
      }
      return true;
    }

    return true;
  }

  close(): void {
    this.dialogue = null;
    this.currentNode = null;
    this.root.style.display = "none";
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
