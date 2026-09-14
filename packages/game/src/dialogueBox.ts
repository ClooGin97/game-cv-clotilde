import type { Dialogue, DialogueNode } from "@game-cv/schema";

const TYPEWRITER_MS_PER_CHAR = 24;

/**
 * RPG-style dialogue panel rendered as a DOM overlay inside the scaled UI layer
 * (see ui/layer.ts). DOM text is easier to wrap/style than Phaser text objects,
 * and it's fine for a turn-based dialogue box that pauses gameplay.
 *
 * Public API used by MainScene: open(dialogue, onClose), handleKey(key), isOpen, close().
 *
 * Key handling per node:
 *   - while the typewriter is running, any key reveals the full text
 *   - linear node (next / end): Space or Enter advances / closes
 *   - choice node: Up/Down/W/S move the cursor, Enter/Space confirm, 1-9 pick directly
 */
export class DialogueBox {
  private root: HTMLDivElement;
  private speakerEl: HTMLDivElement;
  private textEl: HTMLDivElement;
  private choicesEl: HTMLDivElement;
  private moreEl: HTMLDivElement;
  private hintEl: HTMLDivElement;

  private dialogue: Dialogue | null = null;
  private currentNode: DialogueNode | null = null;
  private onClose: (() => void) | null = null;

  private typingTimer: number | null = null;
  private revealed = 0;
  private selectedChoice = 0;
  private choiceEls: HTMLDivElement[] = [];

  constructor(container: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "gcv-panel";
    this.root.style.cssText = `
      position: absolute;
      left: 28px; right: 28px; bottom: 28px;
      min-height: 132px;
      padding: 26px 30px 22px 30px;
      display: none;
      pointer-events: none;
      color: #f4f4f8;
    `;

    this.speakerEl = document.createElement("div");
    this.speakerEl.className = "gcv-pixel";
    this.speakerEl.style.cssText = `
      position: absolute; left: 14px; top: -20px;
      padding: 8px 12px; font-size: 10px; line-height: 1;
      color: #14162b; background: #f4d35e;
      border: 3px solid #14162b; box-shadow: 0 3px 0 0 rgba(0,0,0,0.5);
      white-space: nowrap;
    `;

    this.textEl = document.createElement("div");
    this.textEl.style.cssText = `
      font-size: 27px; line-height: 1.15; min-height: 62px; white-space: pre-wrap;
      text-shadow: 2px 2px 0 rgba(0,0,0,0.6);
    `;

    this.choicesEl = document.createElement("div");
    this.choicesEl.style.cssText = `
      margin-top: 10px; display: none; flex-direction: column; gap: 2px;
      font-size: 25px; line-height: 1.1;
    `;

    this.moreEl = document.createElement("div");
    this.moreEl.className = "gcv-pixel gcv-bob";
    this.moreEl.textContent = "▼";
    this.moreEl.style.cssText = `
      position: absolute; right: 22px; bottom: 12px;
      font-size: 12px; color: #f4d35e; display: none;
    `;

    this.hintEl = document.createElement("div");
    this.hintEl.className = "gcv-pixel";
    this.hintEl.style.cssText = `
      position: absolute; right: 16px; top: -14px;
      font-size: 7px; color: #9a9dc0; background: #14162b; padding: 3px 6px;
    `;

    this.root.append(this.speakerEl, this.textEl, this.choicesEl, this.moreEl, this.hintEl);
    container.appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.dialogue !== null;
  }

  open(dialogue: Dialogue, onClose: () => void): void {
    this.dialogue = dialogue;
    this.onClose = onClose;
    this.root.style.display = "block";
    this.root.animate(
      [{ transform: "translateY(10px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
      { duration: 140, easing: "steps(4)" }
    );
    this.showNode(dialogue.start);
  }

  private get isTyping(): boolean {
    return this.typingTimer !== null;
  }

  private showNode(nodeId: string): void {
    if (!this.dialogue) return;
    const node = this.dialogue.nodes.find((n) => n.id === nodeId);
    if (!node) {
      this.close();
      return;
    }
    this.currentNode = node;
    this.stopTyping();

    this.speakerEl.textContent = node.speaker ?? "";
    this.speakerEl.style.display = node.speaker ? "block" : "none";
    this.choicesEl.style.display = "none";
    this.choicesEl.innerHTML = "";
    this.choiceEls = [];
    this.moreEl.style.display = "none";
    this.hintEl.textContent = "";

    // Typewriter reveal.
    this.revealed = 0;
    this.textEl.textContent = "";
    const full = node.text;
    const tick = (): void => {
      this.revealed += 1;
      this.textEl.textContent = full.slice(0, this.revealed);
      if (this.revealed >= full.length) {
        this.stopTyping();
        this.onTextComplete();
      }
    };
    if (full.length === 0) {
      this.onTextComplete();
    } else {
      this.typingTimer = window.setInterval(tick, TYPEWRITER_MS_PER_CHAR);
    }
  }

  private stopTyping(): void {
    if (this.typingTimer !== null) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
  }

  private finishTyping(): void {
    if (!this.currentNode) return;
    this.stopTyping();
    this.textEl.textContent = this.currentNode.text;
    this.onTextComplete();
  }

  /** Called once the full text of the current node is visible: show choices or the "more" marker. */
  private onTextComplete(): void {
    const node = this.currentNode;
    if (!node) return;

    if (node.choices && node.choices.length > 0) {
      this.selectedChoice = 0;
      node.choices.forEach((choice, i) => {
        const line = document.createElement("div");
        line.style.cssText = `
          display: flex; align-items: baseline; gap: 10px; padding: 2px 8px;
          cursor: pointer; pointer-events: auto;
        `;
        const cursor = document.createElement("span");
        cursor.className = "gcv-pixel";
        cursor.textContent = "▶";
        cursor.style.cssText = "font-size: 12px; width: 16px; color: #f4d35e;";
        const label = document.createElement("span");
        label.textContent = `${i + 1}. ${choice.text}`;
        line.append(cursor, label);
        line.addEventListener("pointerenter", () => this.selectChoice(i));
        line.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectChoice(i);
          this.confirmChoice();
        });
        this.choicesEl.appendChild(line);
        this.choiceEls.push(line);
      });
      this.choicesEl.style.display = "flex";
      this.hintEl.textContent = "↑↓ CHOOSE   ENTER CONFIRM";
      this.selectChoice(0);
    } else {
      this.moreEl.style.display = "block";
      this.hintEl.textContent = node.next ? "SPACE  NEXT" : "SPACE  CLOSE";
    }
  }

  private selectChoice(index: number): void {
    const node = this.currentNode;
    if (!node?.choices) return;
    const count = node.choices.length;
    this.selectedChoice = ((index % count) + count) % count;
    this.choiceEls.forEach((line, i) => {
      const selected = i === this.selectedChoice;
      const cursor = line.firstElementChild as HTMLElement;
      cursor.style.visibility = selected ? "visible" : "hidden";
      cursor.classList.toggle("gcv-blink", selected);
      line.style.color = selected ? "#ffffff" : "#b4b6cc";
      line.style.background = selected ? "rgba(244, 211, 94, 0.12)" : "transparent";
    });
  }

  private confirmChoice(): void {
    const node = this.currentNode;
    if (!node?.choices || !this.isOpen) return;
    const choice = node.choices[this.selectedChoice];
    if (choice) this.showNode(choice.next);
  }

  /** Call on every keydown while the box is open. Returns true if it handled the key. */
  handleKey(key: string): boolean {
    if (!this.isOpen || !this.currentNode) return false;

    // First key press skips the typewriter; the next one advances.
    if (this.isTyping) {
      this.finishTyping();
      return true;
    }

    const node = this.currentNode;
    if (node.choices && node.choices.length > 0) {
      const index = Number(key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < node.choices.length) {
        this.selectChoice(index);
        this.confirmChoice();
        return true;
      }
      const lower = key.toLowerCase();
      if (key === "ArrowUp" || lower === "w") {
        this.selectChoice(this.selectedChoice - 1);
      } else if (key === "ArrowDown" || lower === "s") {
        this.selectChoice(this.selectedChoice + 1);
      } else if (key === " " || key === "Enter") {
        this.confirmChoice();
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
    this.stopTyping();
    this.dialogue = null;
    this.currentNode = null;
    this.root.style.display = "none";
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
