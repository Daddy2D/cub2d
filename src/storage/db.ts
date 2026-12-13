import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Project, ProjectSummary } from "../../shared/schema";
import { migrateLegacyDb } from "./legacyMigration";
import { createMemoryDb } from "./memoryDb";

export type { ProjectSummary } from "../../shared/schema";

interface Cub2DDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { "by-updated": string };
  };
  lessons: { key: string; value: unknown };
  settings: { key: string; value: unknown };
  syncQueue: { key: string; value: unknown };
  meta: { key: string; value: unknown };
}

export type Cub2DDatabase = IDBPDatabase<Cub2DDB>;

export async function openDb(name = "cub2d"): Promise<Cub2DDatabase> {
  // На локальном файле IndexedDB недоступна, и приложение работает из памяти.
  if (typeof location !== "undefined" && location.protocol === "file:") {
    return createMemoryDb();
  }

  const db = await openDB<Cub2DDB>(name, 1, {
    upgrade(db) {
      const projects = db.createObjectStore("projects", { keyPath: "id" });
      projects.createIndex("by-updated", "updatedAt");
      db.createObjectStore("lessons");
      db.createObjectStore("settings");
      db.createObjectStore("syncQueue");
      db.createObjectStore("meta");
    },
  });
  await migrateLegacyDb(db).catch(() => {
    // A broken legacy database must not block the editor.
  });
  return db;
}
