import type { Grid, Lesson, Project, ProjectSummary, SetProfile } from "../../shared/schema";

export type SyncErrorCode = "conflict" | "network" | "auth" | "validation";

export class SyncError extends Error {
  code: SyncErrorCode;
  status?: number;
  revision?: number;

  constructor(code: SyncErrorCode, message: string, status?: number, revision?: number) {
    super(message);
    this.name = "SyncError";
    this.code = code;
    this.status = status;
    this.revision = revision;
  }
}

export interface JoinResult {
  token: string;
  lesson: Lesson;
  projectId: string;
  name?: string;
}

export interface CreateLessonInput {
  title: string;
  date: string;
  setProfile: SetProfile;
  grid: Grid;
}

export interface SyncClient {
  getLesson(code: string): Promise<Lesson>;
  join(code: string, name: string): Promise<JoinResult>;
  upload(project: Project, token: string, baseRevision: number): Promise<{ revision: number }>;
  listProjects(code: string, token: string): Promise<ProjectSummary[]>;
  getProject(id: string, token: string): Promise<{ project: Project; revision: number }>;
  teacherSetup(password: string): Promise<void>;
  teacherLogin(password: string): Promise<string>;
  createLesson(input: CreateLessonInput, token: string): Promise<Lesson>;
}

async function parseError(response: Response): Promise<SyncError> {
  let body: { revision?: number; error?: string } = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }
  if (response.status === 409) {
    return new SyncError("conflict", "Конфликт версий", 409, body.revision);
  }
  if (response.status === 401 || response.status === 403) {
    return new SyncError("auth", body.error ?? "Нет доступа", response.status);
  }
  if (response.status === 400) {
    return new SyncError("validation", body.error ?? "Некорректные данные", 400);
  }
  return new SyncError("network", body.error ?? "Сервер недоступен", response.status);
}

export function createSyncClient(baseUrl: string): SyncClient {
  const root = baseUrl.replace(/\/+$/, "");

  const request = async <T>(
    path: string,
    init: RequestInit = {},
    token?: string,
  ): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(`${root}${path}`, {
        ...init,
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(init.headers ?? {}),
        },
      });
    } catch {
      throw new SyncError("network", "Сервер недоступен");
    }
    if (!response.ok) throw await parseError(response);
    return (await response.json()) as T;
  };

  return {
    getLesson(code) {
      return request<Lesson>(`/api/lessons/${encodeURIComponent(code)}`);
    },
    join(code, name) {
      return request<JoinResult>(`/api/lessons/${encodeURIComponent(code)}/join`, {
        method: "POST",
        body: JSON.stringify({ name }),
      });
    },
    upload(project, token, baseRevision) {
      return request<{ revision: number }>(
        `/api/projects/${encodeURIComponent(project.id)}`,
        { method: "PUT", body: JSON.stringify({ project, baseRevision }) },
        token,
      );
    },
    listProjects(code, token) {
      return request<ProjectSummary[]>(
        `/api/lessons/${encodeURIComponent(code)}/projects`,
        {},
        token,
      );
    },
    getProject(id, token) {
      return request<{ project: Project; revision: number }>(
        `/api/projects/${encodeURIComponent(id)}`,
        {},
        token,
      );
    },
    async teacherSetup(password) {
      await request<{ ok: boolean }>("/api/teacher/setup", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
    },
    async teacherLogin(password) {
      const result = await request<{ token: string }>("/api/teacher/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      return result.token;
    },
    createLesson(input, token) {
      return request<Lesson>(
        "/api/lessons",
        { method: "POST", body: JSON.stringify(input) },
        token,
      );
    },
  };
}
