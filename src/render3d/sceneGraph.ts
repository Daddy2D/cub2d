import * as THREE from "three";
import type { Project } from "../../shared/schema";
import type { RouteResult } from "../domain/solver";
import { buildCubeGroup } from "./cubeMesh";

const toThree = (p: { x: number; y: number; z: number }): THREE.Vector3 =>
  new THREE.Vector3(p.x, p.z, -p.y);

export function buildSceneGraph(project: Project, route: RouteResult): THREE.Group {
  const group = new THREE.Group();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(project.grid.cols + 2, project.grid.rows + 2),
    new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(project.grid.cols / 2, -0.01, project.grid.rows / 2);
  group.add(ground);

  for (const placement of project.placements) {
    const cube = buildCubeGroup(placement.type, {
      rotation: placement.rotation,
      flipped: placement.flipped,
    });
    cube.position.set(
      placement.cell.col - 1,
      placement.cell.level - 1,
      placement.cell.row - 1,
    );
    cube.userData.placementId = placement.id;
    group.add(cube);
  }

  if (route.path.length > 0) {
    const points = route.path.map(toThree);
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: 0xc0392b }),
    );
    line.userData.kind = "route";
    group.add(line);
  }

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.4 }),
  );
  const start = route.path[0];
  if (start) ball.position.copy(toThree(start));
  ball.userData.kind = "ball";
  group.add(ball);

  return group;
}
