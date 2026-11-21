import { describe, it, expect, vi } from "vitest";
import { createSyncClient } from "../../src/sync/client";
import { makeProject } from "../fixtures";

describe("SyncClient", () => {
  it("uploads with baseRevision and returns the new revision", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ revision: 3 }) });
    vi.stubGlobal("fetch", fetchMock);
    const client = createSyncClient("http://teacher:8080");
    const res = await client.upload(makeProject([]), "tok", 2);
    expect(res.revision).toBe(3);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.baseRevision).toBe(2);
  });
  it("throws a conflict error on 409", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 409, json: async () => ({ revision: 5 }) }));
    const client = createSyncClient("http://teacher:8080");
    await expect(client.upload(makeProject([]), "tok", 2)).rejects.toMatchObject({ code: "conflict", revision: 5 });
  });
});
