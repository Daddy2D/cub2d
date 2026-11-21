import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { GridSchema, SetProfileSchema } from "../../shared/schema";
import { requireTeacher } from "../auth";
import type { Db } from "../db";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const CreateLessonSchema = z.object({
  title: z.string().min(1),
  date: z.string().min(1),
  setProfile: SetProfileSchema,
  grid: GridSchema,
});

const JoinSchema = z.object({ name: z.string().min(1).max(120) });

interface LessonRow {
  id: string;
  code: string;
  title: string;
  date: string;
  set_profile: string;
  grid_json: string;
  archived: number;
  created_at: string;
}

const lessonFromRow = (row: LessonRow) => ({
  id: row.id,
  code: row.code,
  title: row.title,
  date: row.date,
  setProfile: row.set_profile,
  grid: JSON.parse(row.grid_json),
  archived: row.archived === 1,
  createdAt: row.created_at,
});

const findLesson = (db: Db, code: string): LessonRow | undefined =>
  db.prepare("SELECT * FROM lessons WHERE code = ? AND archived = 0").get(code.toUpperCase()) as
    | LessonRow
    | undefined;

const generateCode = (db: Db): string => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let code = "";
    for (let index = 0; index < 6; index += 1) {
      code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    const existing = db.prepare("SELECT id FROM lessons WHERE code = ?").get(code);
    if (!existing) return code;
  }
  throw new Error("Не удалось создать код урока");
};

export function registerLessonRoutes(app: FastifyInstance, db: Db): void {
  app.post("/api/lessons", async (request, reply) => {
    if (!(await requireTeacher(request, reply))) return;
    const parsed = CreateLessonSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Некорректные данные урока" });
    const code = generateCode(db);
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(
      "INSERT INTO lessons (id, code, title, date, set_profile, grid_json, archived, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    ).run(
      id,
      code,
      parsed.data.title,
      parsed.data.date,
      parsed.data.setProfile,
      JSON.stringify(parsed.data.grid),
      createdAt,
    );
    return reply.code(201).send({
      id,
      code,
      title: parsed.data.title,
      date: parsed.data.date,
      setProfile: parsed.data.setProfile,
      grid: parsed.data.grid,
      archived: false,
      createdAt,
    });
  });

  app.get<{ Params: { code: string } }>("/api/lessons/:code", async (request, reply) => {
    const lesson = findLesson(db, request.params.code);
    if (!lesson) return reply.code(404).send({ error: "Урок не найден" });
    return lessonFromRow(lesson);
  });

  app.post<{ Params: { code: string } }>("/api/lessons/:code/join", async (request, reply) => {
    const lesson = findLesson(db, request.params.code);
    if (!lesson) return reply.code(404).send({ error: "Урок не найден" });
    const parsed = JoinSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Введите имя" });
    const projectId = randomUUID();
    const token = app.jwt.sign(
      { role: "student", lessonId: lesson.id, name: parsed.data.name },
      { expiresIn: "24h" },
    );
    return { token, lesson: lessonFromRow(lesson), projectId, name: parsed.data.name };
  });

  app.get<{ Params: { code: string } }>(
    "/api/lessons/:code/projects",
    async (request, reply) => {
      if (!(await requireTeacher(request, reply))) return;
      const lesson = findLesson(db, request.params.code);
      if (!lesson) return reply.code(404).send({ error: "Урок не найден" });
      const rows = db
        .prepare("SELECT id, data_json, revision, updated_at FROM projects WHERE lesson_id = ?")
        .all(lesson.id) as Array<{
        id: string;
        data_json: string;
        revision: number;
        updated_at: string;
      }>;
      return rows.map((row) => {
        const project = JSON.parse(row.data_json);
        return {
          id: row.id,
          title: project.title ?? "",
          authors: project.authors ?? "",
          updatedAt: row.updated_at,
          revision: row.revision,
        };
      });
    },
  );
}
