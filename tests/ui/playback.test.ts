import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePlayback } from "../../src/ui/usePlayback";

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
});
