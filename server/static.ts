import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import fastifyStatic from "@fastify/static";
import type { FastifyInstance } from "fastify";

export async function registerStatic(app: FastifyInstance, appDist: string): Promise<void> {
  const root = resolve(appDist);
  if (!existsSync(join(root, "index.html"))) return;
  await app.register(fastifyStatic, { root, prefix: "/" });
  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith("/api/")) {
      return reply.code(404).send({ error: "Не найдено" });
    }
    return reply.sendFile("index.html");
  });
}
