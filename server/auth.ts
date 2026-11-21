import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Db } from "./db";

const PasswordSchema = z.object({ password: z.string().min(8) });

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function requireTeacher(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<boolean> {
  try {
    await request.jwtVerify();
    const user = request.user as { role?: string };
    if (user.role !== "teacher") {
      reply.code(403).send({ error: "Нужен аккаунт учителя" });
      return false;
    }
    return true;
  } catch {
    reply.code(401).send({ error: "Нужен вход учителя" });
    return false;
  }
}

export async function requireStudent(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<{ lessonId: string } | null> {
  try {
    await request.jwtVerify();
    const user = request.user as { role?: string; lessonId?: string };
    if (user.role !== "student" || !user.lessonId) {
      reply.code(403).send({ error: "Нужен вход ученика" });
      return null;
    }
    return { lessonId: user.lessonId };
  } catch {
    reply.code(401).send({ error: "Нужен вход ученика" });
    return null;
  }
}

export function registerAuth(app: FastifyInstance, db: Db): void {
  app.post("/api/teacher/setup", async (request, reply) => {
    const parsed = PasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Пароль должен быть не короче 8 символов" });
    }
    const existing = db.prepare("SELECT id FROM teachers LIMIT 1").get();
    if (existing) return reply.code(409).send({ error: "Учитель уже создан" });
    db.prepare("INSERT INTO teachers (id, password_hash, created_at) VALUES (?, ?, ?)").run(
      "teacher",
      hashPassword(parsed.data.password),
      new Date().toISOString(),
    );
    return reply.code(201).send({ ok: true });
  });

  app.post("/api/teacher/login", async (request, reply) => {
    const parsed = PasswordSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Неверный пароль" });
    const row = db.prepare("SELECT password_hash FROM teachers WHERE id = ?").get("teacher") as
      | { password_hash: string }
      | undefined;
    if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
      return reply.code(401).send({ error: "Неверный пароль" });
    }
    const token = app.jwt.sign({ role: "teacher" }, { expiresIn: "8h" });
    return { token };
  });
}
