import { copyFileSync, existsSync } from "node:fs";

/**
 * One-time copy of the old-brand SQLite file. The legacy name lives only here.
 */
export function migrateLegacySqlite(dbPath: string): void {
  if (dbPath !== "cub2d.sqlite") return;
  if (existsSync(dbPath)) return;
  if (!existsSync("cuboro.sqlite")) return;
  copyFileSync("cuboro.sqlite", dbPath);
  console.log("Старая база cuboro.sqlite скопирована в cub2d.sqlite");
}
