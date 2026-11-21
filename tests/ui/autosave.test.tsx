import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAutosave } from "../../src/ui/useAutosave";
import { makeProject } from "../fixtures";

describe("useAutosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("saves after the delay", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook(({ p }) => useAutosave(p, save, 500), { initialProps: { p: makeProject([]) } });
    rerender({ p: makeProject([{ id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false }]) });
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(save).toHaveBeenCalledTimes(1);
  });
});
