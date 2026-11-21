import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { ProjectSchema } from "../../shared/schema";
import type { Db } from "../db";

const UploadSchema = z.object({
  project: ProjectSchema,
  baseRevision: z.number().int().min(0),
});

interface ProjectRow {
  id: string;
  lesson_id: string | null;
  data_json: string;
  revision: number;
  updated_at: string;
}

const access = async (
  request: FastifyRequest,
  reply: FastifyReply,
  lessonId: string | null,
  allowNullLesson = false,
): Promise<{ role: "teacher" | "student"; lessonId?: string } | null> => {
  try {
    await request.jwtVerify();
  } catch {
    reply.code(401).send({ error: "Нужен вход" });
    return null;
  }
  const user = request.user as { role?: string; lessonId?: string };
  if (user.role === "teacher") return { role: "teacher" };
  if (user.role === "student" && user.lessonId) {
    if (lessonId && lessonId !== user.lessonId) {
      reply.code(403).send({ error: "Работа другого урока" });
      return null;
    }
    if (!lessonId && !allowNullLesson) {
      reply.code(403).send({ error: "Работа вне урока" });
      return null;
    }
    return { role: "student", lessonId: user.lessonId };
  }
  reply.code(403).send({ error: "Нет доступа" });
  return null;
};

export function registerProjectRoutes(app: FastifyInstance, db: Db): void {
  app.get("/api/health", async () => ({ ok: true }));

  app.put<{ Params: { id: string } }>("/api/projects/:id", async (request, reply) => {
    const parsed = UploadSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Некорректный проект" });
    if (parsed.data.project.id !== request.params.id) {
      return reply.code(400).send({ error: "id проекта не совпадает" });
    }
    const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(request.params.id) as
      | ProjectRow
      | undefined;
    const user = row
      ? await access(request, reply, row.lesson_id)
      : await access(request, reply, null, true);
    if (!user) return;
    const lessonId = user.role === "student" ? user.lessonId : parsed.data.project.lessonId ?? null;
    const project = { ...parsed.data.project, lessonId: lessonId ?? undefined };

    if (!row) {
      if (parsed.data.baseRevision !== 0) {
        return reply.code(409).send({ revision: 0, project: null });
      }
      db.prepare(
        "INSERT INTO projects (id, lesson_id, data_json, revision, updated_at) VALUES (?, ?, ?, 1, ?)",
      ).run(project.id, lessonId ?? null, JSON.stringify(project), new Date().toISOString());
      return { revision: 1 };
    }

    if (parsed.data.baseRevision !== row.revision) {
      return reply.code(409).send({
        revision: row.revision,
        project: JSON.parse(row.data_json),
      });
    }
    const revision = row.revision + 1;
    db.prepare("UPDATE projects SET data_json = ?, revision = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify(project),
      revision,
      new Date().toISOString(),
      project.id,
    );
    return { revision };
  });

  app.get<{ Params: { id: string } }>("/api/projects/:id", async (request, reply) => {
    const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(request.params.id) as
      | ProjectRow
      | undefined;
    if (!row) return reply.code(404).send({ error: "Работа не найдена" });
    const user = await access(request, reply, row.lesson_id);
    if (!user) return;
    return { project: JSON.parse(row.data_json), revision: row.revision };
  });
}
