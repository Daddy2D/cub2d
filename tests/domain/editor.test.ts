import { describe, it, expect } from "vitest";
import { createEditorState, editorReducer } from "../../src/domain/editor";
import { makeProject } from "../fixtures";

const base = () => createEditorState(makeProject([]));

describe("editor reducer", () => {
  it("places a cube and selects it", () => {
    const s = editorReducer(base(), { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 2 });
    expect(s.project.placements).toHaveLength(1);
    expect(s.selectedId).toBe(s.project.placements[0].id);
  });
  it("does not place on an occupied cell", () => {
    let s = editorReducer(base(), { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 2 });
    s = editorReducer(s, { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 3 });
    expect(s.project.placements).toHaveLength(1);
    expect(s.project.placements[0].type).toBe(2);
  });
  it("rotates, flips, moves, and erases", () => {
    let s = editorReducer(base(), { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 2 });
    const id = s.selectedId!;
    s = editorReducer(s, { type: "rotate", id, delta: 90 });
    expect(s.project.placements[0].rotation).toBe(90);
    s = editorReducer(s, { type: "flip", id });
    expect(s.project.placements[0].flipped).toBe(true);
    s = editorReducer(s, { type: "move", id, cell: { col: 2, row: 1, level: 1 } });
    expect(s.project.placements[0].cell.col).toBe(2);
    s = editorReducer(s, { type: "erase", id });
    expect(s.project.placements).toHaveLength(0);
  });
  it("sets a start only on 11/12", () => {
    let s = editorReducer(base(), { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 2 });
    const two = s.selectedId!;
    s = editorReducer(s, { type: "setStart", placementId: two, side: "W" });
    expect(s.project.start).toBeNull();
    expect(s.notice).toMatch(/11|12/);
    s = editorReducer(s, { type: "place", cell: { col: 2, row: 1, level: 1 }, cubeType: 11 });
    const eleven = s.selectedId!;
    s = editorReducer(s, { type: "setStart", placementId: eleven, side: "W" });
    expect(s.project.start).toEqual({ placementId: eleven, side: "W" });
  });
  it("undoes and redoes", () => {
    let s = editorReducer(base(), { type: "place", cell: { col: 1, row: 1, level: 1 }, cubeType: 2 });
    s = editorReducer(s, { type: "undo" });
    expect(s.project.placements).toHaveLength(0);
    s = editorReducer(s, { type: "redo" });
    expect(s.project.placements).toHaveLength(1);
  });
  it("removes only an empty top level", () => {
    let s = editorReducer(base(), { type: "addLevel" });
    expect(s.maxLevel).toBe(2);
    s = editorReducer(s, { type: "removeLevel" });
    expect(s.maxLevel).toBe(1);
    s = editorReducer(editorReducer(s, { type: "addLevel" }), { type: "place", cell: { col: 1, row: 1, level: 2 }, cubeType: 2 });
    s = editorReducer(s, { type: "removeLevel" });
    expect(s.maxLevel).toBe(2);
    expect(s.notice).toMatch(/уров/);
  });
  it("resizes only when no cube is outside", () => {
    let s = editorReducer(base(), { type: "place", cell: { col: 8, row: 1, level: 1 }, cubeType: 2 });
    s = editorReducer(s, { type: "resizeSheet", grid: { cols: 6, rows: 8 } });
    expect(s.project.grid).toEqual({ cols: 11, rows: 8 });
    expect(s.notice).toMatch(/границ/i);
    s = editorReducer(s, { type: "move", id: s.selectedId!, cell: { col: 1, row: 1, level: 1 } });
    s = editorReducer(s, { type: "resizeSheet", grid: { cols: 6, rows: 8 } });
    expect(s.project.grid).toEqual({ cols: 6, rows: 8 });
  });
});
