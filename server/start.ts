import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import { buildServer } from "./index";
import { migrateLegacySqlite } from "./legacyDb";

async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? 8080);
  const host = process.env.HOST ?? "0.0.0.0";
  const secretFile = process.env.JWT_SECRET_FILE ?? "jwt-secret.txt";
  let jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    if (existsSync(secretFile)) {
      jwtSecret = readFileSync(secretFile, "utf8").trim();
    } else {
      jwtSecret = randomBytes(32).toString("hex");
      writeFileSync(secretFile, jwtSecret, { mode: 0o600 });
    }
  }
  const dbPath = process.env.DB_PATH ?? "cub2d.sqlite";
  migrateLegacySqlite(dbPath);
  const app = await buildServer({
    dbPath,
    appDist: process.env.APP_DIST ?? "dist",
    jwtSecret,
  });
  await app.listen({ port, host });
  console.log(`Cub2D server: http://localhost:${port}`);
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter((item) => item && item.family === "IPv4" && !item.internal)
    .map((item) => `http://${item!.address}:${port}`);
  for (const address of addresses) console.log(`LAN: ${address}`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
