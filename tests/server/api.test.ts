// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { buildServer } from "../../server/index";
import { makeProject } from "../fixtures";

let app: Awaited<ReturnType<typeof buildServer>>;
beforeEach(async () => {
  app = await buildServer({ dbPath: ":memory:", appDist: "dist", jwtSecret: "test-secret" });
});
afterEach(async () => {
  if (app) await app.close();
});

describe("server API", () => {
  it("sets up a teacher and logs in", async () => {
    expect((await app.inject({ method: "POST", url: "/api/teacher/setup", payload: { password: "school123" } })).statusCode).toBe(201);
    const login = await app.inject({ method: "POST", url: "/api/teacher/login", payload: { password: "school123" } });
    expect(login.statusCode).toBe(200);
    expect(login.json().token).toBeTruthy();
  });
  it("creates a lesson and joins with a code", async () => {
    await app.inject({ method: "POST", url: "/api/teacher/setup", payload: { password: "school123" } });
    const login = await app.inject({ method: "POST", url: "/api/teacher/login", payload: { password: "school123" } });
    const token = login.json().token;
    const lesson = await app.inject({ method: "POST", url: "/api/lessons", headers: { authorization: `Bearer ${token}` }, payload: { title: "Урок", date: "2026-11-22", setProfile: "standard54", grid: { cols: 11, rows: 8 } } });
    expect(lesson.statusCode).toBe(201);
    const code = lesson.json().code;
    const join = await app.inject({ method: "POST", url: `/api/lessons/${code}/join`, payload: { name: "Аня" } });
    expect(join.statusCode).toBe(200);
    expect(join.json().token).toBeTruthy();
  });
  it("uploads a project and rejects a stale revision", async () => {
    await app.inject({ method: "POST", url: "/api/teacher/setup", payload: { password: "school123" } });
    const login = await app.inject({ method: "POST", url: "/api/teacher/login", payload: { password: "school123" } });
    const teacher = login.json().token;
    const lesson = await app.inject({ method: "POST", url: "/api/lessons", headers: { authorization: `Bearer ${teacher}` }, payload: { title: "Урок", date: "2026-11-22", setProfile: "standard54", grid: { cols: 11, rows: 8 } } });
    const code = lesson.json().code;
    const join = await app.inject({ method: "POST", url: `/api/lessons/${code}/join`, payload: { name: "Аня" } });
    const student = join.json().token;
    const project = makeProject([]);
    const first = await app.inject({ method: "PUT", url: `/api/projects/${project.id}`, headers: { authorization: `Bearer ${student}` }, payload: { project, baseRevision: 0 } });
    expect(first.statusCode).toBe(200);
    expect(first.json().revision).toBe(1);
    const stale = await app.inject({ method: "PUT", url: `/api/projects/${project.id}`, headers: { authorization: `Bearer ${student}` }, payload: { project, baseRevision: 0 } });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().revision).toBe(1);
  });
});
