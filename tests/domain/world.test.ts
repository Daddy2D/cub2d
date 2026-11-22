import { describe, it, expect } from "vitest";
import { buildWorld, findConnections } from "../../src/domain/world";
import { ProjectSchema } from "../../shared/schema";

const project = (placements: any[]) => ProjectSchema.parse({
  schemaVersion: 1, id: "p", title: "t", authors: "a", date: "2026-11-22",
  setProfile: "standard54", grid: { cols: 11, rows: 8 }, placements,
  start: null, createdAt: "2026-11-22T00:00:00.000Z", updatedAt: "2026-11-22T00:00:00.000Z", revision: 0,
});

describe("world connections", () => {
  it("connects two cube 2 tunnels and grooves at the same level", () => {
    const w = buildWorld(project([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]));
    const c = findConnections(w);
    expect(c.some((x) => x.kind === "groove")).toBe(true);
    expect(c.some((x) => x.kind === "tunnel")).toBe(true);
    expect(c.some((x) => x.kind === "groove" && x.from.placementId === "b" && x.to.placementId === "a")).toBe(true);
  });
  it("connects a flipped cube 3 bottom groove to the lower cube's top groove", () => {
    const w = buildWorld(project([
      { id: "low", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 3, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: true },
    ]));
    expect(findConnections(w).some((x) => x.kind === "cover")).toBe(true);
  });
  it("does not connect an unflipped cube 4 flat bottom as an invisible groove", () => {
    const w = buildWorld(project([
      { id: "low", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 4, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "cover")).toBe(false);
  });
  it("connects 7's descending tunnel to a lower south groove", () => {
    const w = buildWorld(project([
      { id: "seven", type: 7, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 1, row: 2, level: 1 }, rotation: 90, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "descent")).toBe(true);
  });
  it("transforms a rotated 7 exit side before matching", () => {
    const w = buildWorld(project([
      { id: "seven", type: 7, cell: { col: 1, row: 1, level: 2 }, rotation: 270, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "descent")).toBe(true);
  });
  it("does not build a descending exit for a flipped 7", () => {
    const w = buildWorld(project([
      { id: "seven", type: 7, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: true },
      { id: "low", type: 2, cell: { col: 1, row: 2, level: 1 }, rotation: 90, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "descent")).toBe(false);
  });
  it("connects 11's drop to a same-level east tunnel", () => {
    const w = buildWorld(project([
      { id: "eleven", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "two", type: 2, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "drop-tunnel")).toBe(true);
  });
  it("connects 12's drop to a lower east groove", () => {
    const w = buildWorld(project([
      { id: "twelve", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "two", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]));
    expect(findConnections(w).some((x) => x.kind === "drop-groove")).toBe(true);
  });
  it("drops east into the facing west port, not backwards across the border", () => {
    const w = buildWorld(project([
      { id: "twelve", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "west", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "east", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]));
    const drops = findConnections(w).filter((x) => x.kind === "drop-groove");
    expect(drops.some((x) => x.to.placementId === "east")).toBe(true);
    expect(drops.some((x) => x.to.placementId === "west")).toBe(false);
  });
  it("marks a lower groove blocked when the upper cube has no matching bottom groove", () => {
    const p = project([
      { id: "low", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 4, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    const w = buildWorld(p);
    expect(w.channels.find((c) => c.placementId === "low" && c.spec.kind === "groove")?.coveredBy).toBe("up");
    expect(w.channels.find((c) => c.placementId === "low" && c.spec.kind === "groove")?.blocked).toBe(true);
  });
});
