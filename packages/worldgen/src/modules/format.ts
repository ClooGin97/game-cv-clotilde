/** Small text helpers shared by NPC modules. */

export function formatRange(start?: string, end?: string | null): string | undefined {
  if (!start) return undefined;
  const year = (d: string) => d.slice(0, 4);
  if (end === null) return `${year(start)}–now`;
  if (end === undefined) return year(start);
  // A one-day conference talk parses as 2025 to 2025; say "2025", not "2025–2025".
  if (year(start) === year(end)) return year(start);
  return `${year(start)}–${year(end)}`;
}

export function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

/**
 * Shortens text for an NPC's name label. Real CVs have 70-character paper titles and
 * institution names that do not fit above someone's head; the full text still goes in
 * the dialogue, so nothing is lost.
 */
export function shorten(text: string, max = 40): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:]+$/, "")}…`;
}
