import { buildServer } from "./index";

async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? 8080);
  const host = process.env.HOST ?? "0.0.0.0";
  const jwtSecret = process.env.JWT_SECRET ?? "cuboro-local-change-me";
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
