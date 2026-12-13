import { openDB } from "idb";
import type { Cub2DDatabase } from "./db";

/**
 * One-time migration from the old brand keys. Kept in a single legacy module:
 * it is the only place that is allowed to know the old names.
 */
const LEGACY_DB = "cuboro";
const STORES = ["projects", "lessons", "settings", "syncQueue", "meta"] as const;

const createSchema = (db: any): void => {
  const projects = db.createObjectStore("projects", { keyPath: "id" });
  projects.createIndex("by-updated", "updatedAt");
  db.createObjectStore("lessons");
  db.createObjectStore("settings");
  db.createObjectStore("syncQueue");
  db.createObjectStore("meta");
};

const copyKey = (storage: Storage, from: string, to: string): void => {
  try {
    if (storage.getItem(to) !== null) return;
    const value = storage.getItem(from);
    if (value !== null) storage.setItem(to, value);
  } catch {
    // Storage can be unavailable; the app still works.
  }
};

export function migrateLegacyStorage(): void {
  const sessionPairs: Array<[string, string]> = [
    ["cuboro-session", "cub2d-session"],
    ["cuboro-teacher", "cub2d-teacher"],
  ];
  const localPairs: Array<[string, string]> = [
    ["cuboro-view", "cub2d-view"],
    ["cuboro-zoom", "cub2d-zoom"],
    ["cuboro-sync-queue", "cub2d-sync-queue"],
  ];
  try {
    for (const [from, to] of sessionPairs) copyKey(sessionStorage, from, to);
    for (const [from, to] of localPairs) copyKey(localStorage, from, to);
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("cuboro-sync-queue:")) {
        copyKey(localStorage, key, `cub2d-sync-queue:${key.slice("cuboro-sync-queue:".length)}`);
      }
    }
  } catch {
    // Storage can be unavailable; the app still works.
  }
}

export async function migrateLegacyDb(db: Cub2DDatabase): Promise<void> {
  const marker = await db.get("meta", "legacy-migrated");
  if (marker) return;

  let existed = true;
  if (typeof indexedDB.databases === "function") {
    try {
      const databases = await indexedDB.databases();
      existed = databases.some((database) => database.name === LEGACY_DB);
    } catch {
      existed = true;
    }
  }
  if (!existed) {
    await db.put("meta", { id: "legacy-migrated", at: new Date().toISOString(), copied: 0 }, "legacy-migrated");
    return;
  }

  let legacy: Awaited<ReturnType<typeof openDB>> | null = null;
  try {
    legacy = await openDB(LEGACY_DB, 1, { upgrade: createSchema });
    const anyLegacy = legacy as unknown as {
      getAllKeys(store: string): Promise<IDBValidKey[]>;
      get(store: string, key: IDBValidKey): Promise<unknown>;
    };
    const anyDb = db as unknown as {
      get(store: string, key: IDBValidKey): Promise<unknown>;
      put(store: string, value: unknown, key?: IDBValidKey): Promise<unknown>;
    };

    let copied = 0;
    for (const store of STORES) {
      const keys = await anyLegacy.getAllKeys(store);
      for (const key of keys) {
        const value = await anyLegacy.get(store, key);
        if (value === undefined) continue;
        if (store === "projects") {
          const id = (value as { id?: string }).id;
          if (!id || (await anyDb.get("projects", id))) continue;
          await anyDb.put("projects", value);
        } else {
          if (await anyDb.get(store, key)) continue;
          await anyDb.put(store, value, key);
        }
        copied += 1;
      }
    }

    await anyDb.put("meta", { id: "legacy-migrated", at: new Date().toISOString(), copied }, "legacy-migrated");
    if (copied === 0) indexedDB.deleteDatabase(LEGACY_DB);
  } catch {
    // A broken legacy database must not block the new one.
  } finally {
    legacy?.close();
  }
}
