import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { buildServer } from "./index";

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
  const app = await buildServer({
    dbPath: process.env.DB_PATH ?? "cuboro.sqlite",
    appDist: process.env.APP_DIST ?? "dist",
    jwtSecret,
  });
  await app.listen({ port, host });
  console.log(`CUBORO server: http://${host}:${port}`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
