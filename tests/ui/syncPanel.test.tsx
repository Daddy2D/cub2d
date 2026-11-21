import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { SyncPanel } from "../../src/ui/SyncPanel";
import { SyncQueue } from "../../src/sync/queue";
import { makeProject } from "../fixtures";

beforeEach(() => {
  localStorage.clear();
});

describe("SyncPanel", () => {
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
