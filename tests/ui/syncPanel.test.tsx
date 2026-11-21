import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { SyncPanel } from "../../src/ui/SyncPanel";
import { SyncQueue } from "../../src/sync/queue";
import { makeProject } from "../fixtures";

beforeEach(() => {
  localStorage.clear();
});

describe("SyncPanel", () => {
  it("removes only the resolved item when loading the server version", async () => {
    const queue = new SyncQueue();
    queue.enqueue(makeProject([]));
    queue.enqueue(makeProject([], { id: "p2" }));
    const client = {
      upload: vi.fn().mockRejectedValue({ code: "conflict", revision: 2 }),
      getProject: vi.fn().mockResolvedValue({
        project: makeProject([], { id: "p1" }),
        revision: 5,
      }),
    } as any;
    const onServerProject = vi.fn();
    const { getByRole, findByRole } = render(
      <SyncPanel
        queue={queue}
        client={client}
        token="tok"
        onUploaded={vi.fn()}
        onServerProject={onServerProject}
      />,
    );
    fireEvent.click(getByRole("button", { name: /синхронизировать/i }));
    fireEvent.click(await findByRole("button", { name: /загрузить серверную/i }));
    expect(await client.getProject).toHaveBeenCalledWith("p1", "tok");
    expect(onServerProject).toHaveBeenCalledWith(expect.objectContaining({ id: "p1" }), 5);
    expect(queue.pending()).toBe(1);
  });
  it("flushes the queue and reports the uploaded count", async () => {
    const queue = new SyncQueue();
    queue.enqueue(makeProject([]));
    const client = { upload: vi.fn().mockResolvedValue({ revision: 1 }) } as any;
    const onUploaded = vi.fn();
    const { getByRole, findByText } = render(
      <SyncPanel queue={queue} client={client} token="tok" onUploaded={onUploaded} />,
    );
    fireEvent.click(getByRole("button", { name: /синхронизировать/i }));
    expect(await findByText(/1/)).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledWith(1);
  });
});
