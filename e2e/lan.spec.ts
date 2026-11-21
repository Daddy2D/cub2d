import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { makeProject } from "../tests/fixtures";

const port = 8123;
const root = `http://127.0.0.1:${port}`;

test("teacher collects a student's work over HTTP", async ({ request }) => {
  test.skip(!existsSync("dist-server/index.cjs"), "server bundle not built");
  const server = spawn(process.execPath, ["dist-server/index.cjs"], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      DB_PATH: ":memory:",
      APP_DIST: "dist",
    },
    stdio: "ignore",
  });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      try {
        const health = await request.get(`${root}/api/health`);
        if (health.ok()) {
          ready = true;
          break;
        }
      } catch {
        // wait for the server
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(ready).toBe(true);

    expect((await request.post(`${root}/api/teacher/setup`, { data: { password: "school123" } })).status()).toBe(201);
    const login = await request.post(`${root}/api/teacher/login`, { data: { password: "school123" } });
    const teacher = (await login.json()).token as string;

    const lesson = await request.post(`${root}/api/lessons`, {
      headers: { authorization: `Bearer ${teacher}` },
      data: { title: "Урок", date: "2026-11-22", setProfile: "standard54", grid: { cols: 11, rows: 8 } },
    });
    const code = (await lesson.json()).code as string;
    const join = await request.post(`${root}/api/lessons/${code}/join`, { data: { name: "Аня" } });
    const student = (await join.json()).token as string;

    const project = makeProject([]);
    const upload = await request.put(`${root}/api/projects/${project.id}`, {
      headers: { authorization: `Bearer ${student}` },
      data: { project, baseRevision: 0 },
    });
    expect(upload.status()).toBe(200);

    const list = await request.get(`${root}/api/lessons/${code}/projects`, {
      headers: { authorization: `Bearer ${teacher}` },
    });
    expect(await list.json()).toContainEqual(expect.objectContaining({ id: project.id }));
  } finally {
    server.kill();
  }
});
