import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Project, ProjectSummary } from "../../shared/schema";

export type { ProjectSummary } from "../../shared/schema";

interface CuboroDB extends DBSchema {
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

export type CuboroDatabase = IDBPDatabase<CuboroDB>;

export function openDb(name = "cuboro"): Promise<CuboroDatabase> {
  return openDB<CuboroDB>(name, 1, {
    upgrade(db) {
      const projects = db.createObjectStore("projects", { keyPath: "id" });
      projects.createIndex("by-updated", "updatedAt");
      db.createObjectStore("lessons");
      db.createObjectStore("settings");
      db.createObjectStore("syncQueue");
      db.createObjectStore("meta");
    },
  });
}
