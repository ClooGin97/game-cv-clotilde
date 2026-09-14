/** Small text helpers shared by NPC modules. */

export function formatRange(start?: string, end?: string | null): string | undefined {
  if (!start) return undefined;
  const year = (d: string) => d.slice(0, 4);
  if (end === null) return `${year(start)}–now`;
  if (end === undefined) return year(start);
  return `${year(start)}–${year(end)}`;
}

export function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
