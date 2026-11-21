import rateLimit from "@fastify/rate-limit";
import jwt from "@fastify/jwt";
import Fastify, { type FastifyInstance } from "fastify";
import { registerAuth } from "./auth";
import { createDb } from "./db";
import { registerLessonRoutes } from "./routes/lessons";
import { registerProjectRoutes } from "./routes/projects";
import { registerStatic } from "./static";

export interface ServerOptions {
  dbPath: string;
  appDist: string;
  jwtSecret: string;
}

export async function buildServer(options: ServerOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024 });
  const db = createDb(options.dbPath);

  await app.register(jwt, { secret: options.jwtSecret });
  await app.register(rateLimit, { max: 200, timeWindow: "1 minute" });

  registerAuth(app, db);
  registerLessonRoutes(app, db);
  registerProjectRoutes(app, db);
  await registerStatic(app, options.appDist);

  app.addHook("onClose", async () => {
    db.close();
  });

  return app;
}
