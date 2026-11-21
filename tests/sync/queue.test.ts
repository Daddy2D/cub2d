import { describe, it, expect, vi, beforeEach } from "vitest";
import { SyncQueue } from "../../src/sync/queue";
import { makeProject } from "../fixtures";

beforeEach(() => {
  localStorage.clear();
});

describe("SyncQueue", () => {
  it("keeps a project when the network is down and flushes later", async () => {
    const queue = new SyncQueue();
    queue.enqueue(makeProject([]));
    const client = { upload: vi.fn().mockRejectedValueOnce({ code: "network" }).mockResolvedValueOnce({ revision: 1 }) } as any;
    await expect(queue.flush(client, "tok")).resolves.toMatchObject({ uploaded: 0, pending: 1 });
    await expect(queue.flush(client, "tok")).resolves.toMatchObject({ uploaded: 1, pending: 0 });
  });
  it("stops on a conflict and keeps the item", async () => {
    const queue = new SyncQueue();
    queue.enqueue(makeProject([]));
    const client = { upload: vi.fn().mockRejectedValue({ code: "conflict", revision: 4 }) } as any;
    await expect(queue.flush(client, "tok")).resolves.toMatchObject({ conflict: true, pending: 1 });
  });
  it("restores the queue after a reload", () => {
    const queue = new SyncQueue();
    queue.enqueue(makeProject([]));
    expect(new SyncQueue().pending()).toBe(1);
  });
});
