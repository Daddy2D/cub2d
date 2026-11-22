import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePlayback } from "../../src/ui/usePlayback";
import { solve } from "../../src/domain/solver";
import { makeProject } from "../fixtures";

const route = {
  path: [{ x: 0.5, y: -0.5, z: 1 }, { x: 1.5, y: -0.5, z: 1 }],
  segments: [{ kind: "groove" as const, placementId: "a", path: [{ x: 0.5, y: -0.5, z: 1 }, { x: 1.5, y: -0.5, z: 1 }] }],
  touches: { a: 1 }, totalTouches: 1, finish: { kind: "surface" as const }, errors: [],
};

describe("2D playback", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("advances the playhead and stops at the end", () => {
    const { result } = renderHook(() => usePlayback(route, 1));
    act(() => result.current.play());
    act(() => { vi.advanceTimersByTime(2000); });
    expect(result.current.state.t).toBeGreaterThan(0);
    expect(result.current.state.t).toBeLessThanOrEqual(1);
  });
  it("can restart and pause", () => {
    const { result } = renderHook(() => usePlayback(route, 1));
    act(() => result.current.play());
    act(() => { vi.advanceTimersByTime(200); });
    act(() => result.current.pause());
    act(() => result.current.restart());
    expect(result.current.state.t).toBe(0);
    expect(result.current.state.playing).toBe(false);
  });
  it("follows a real level-2 route", () => {
    const project = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 3, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: { placementId: "s", side: "W" } });
    const solved = solve(project);
    expect(solved.errors).toEqual([]);
    const { result } = renderHook(() => usePlayback(solved, 1));
    expect(result.current.state.level).toBe(2);
    act(() => result.current.play());
    act(() => { vi.advanceTimersByTime(200); });
    expect(result.current.state.level).toBeGreaterThanOrEqual(1);
  });
});
