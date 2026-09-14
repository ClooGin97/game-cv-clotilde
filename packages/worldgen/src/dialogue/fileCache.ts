import { readFile, writeFile } from "node:fs/promises";
import type { CacheStore, DialogueCache } from "./enrich.ts";

/** JSON-file cache for Node callers (the CLI and the demo server). */
export function fileCache(path: string): CacheStore {
  return {
    async load(): Promise<DialogueCache> {
      try {
        return JSON.parse(await readFile(path, "utf8")) as DialogueCache;
      } catch {
        return {};
      }
    },
    async save(cache: DialogueCache): Promise<void> {
      await writeFile(path, JSON.stringify(cache, null, 2) + "\n");
    },
  };
}
