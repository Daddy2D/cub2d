import { describe, it, expect } from "vitest";
import { buildCubeGroup } from "../../src/render3d/cubeMesh";
import { buildSceneGraph } from "../../src/render3d/sceneGraph";
import { makeProject } from "../fixtures";

const emptyRoute = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };

describe("3D geometry", () => {
  it("builds a cube group with a body and channel meshes", () => {
    const g = buildCubeGroup(2, { rotation: 0, flipped: false });
    expect(g.children.length).toBeGreaterThan(2);
    expect(g.userData.type).toBe(2);
  });
  it("builds one group per placement", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(buildSceneGraph(p, emptyRoute).children.filter((c) => c.userData.type)).toHaveLength(2);
  });
  it("uses a different group for 12's side drop", () => {
    const g11 = buildCubeGroup(11, { rotation: 0, flipped: false });
    const g12 = buildCubeGroup(12, { rotation: 0, flipped: false });
    expect(g11.userData.drop).toBe("same-level-side");
    expect(g12.userData.drop).toBe("lower-side");
  });
  it("places the route line at the same height as the cube groove", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    const route = {
      path: [{ x: 0.5, y: -0.5, z: 1 }],
      segments: [
        {
          kind: "groove" as const,
          placementId: "a",
          path: [{ x: 0.5, y: -0.5, z: 1 }, { x: 1, y: -0.5, z: 1 }],
        },
      ],
      touches: {}, totalTouches: 0, finish: null, errors: [],
    };
    const graph = buildSceneGraph(project, route);
    const line = graph.children.find((child) => child.userData.kind === "route") as any;
    expect(line.geometry.attributes.position.getZ(0)).toBeCloseTo(0.5);
  });
});
