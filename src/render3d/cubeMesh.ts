import * as THREE from "three";
import type { CubeTypeId } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { effectiveGrooves, orientChannel } from "../domain/orientation";
import type { ChannelSpec, Orientation, Vec3 } from "../domain/types";

const BODY = new THREE.MeshStandardMaterial({ color: 0xd8c7a8, roughness: 0.88, metalness: 0 });
const CHANNEL = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.95, metalness: 0 });
const COLLECTOR = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.9, metalness: 0 });

const toThree = (p: Vec3): THREE.Vector3 => new THREE.Vector3(p.x, p.z, 1 - p.y);

const channelMesh = (
  channel: ChannelSpec,
  orientation: Orientation,
  alreadyOriented = false,
): THREE.Mesh => {
  const oriented = alreadyOriented ? channel : orientChannel(channel, orientation);
  const points = oriented.path.map(toThree);
  if (points.length < 2) {
    return new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), CHANNEL.clone());
  }
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.1);
  const geometry = new THREE.TubeGeometry(curve, Math.max(8, points.length * 6), 0.07, 8, false);
  const mesh = new THREE.Mesh(geometry, CHANNEL.clone());
  mesh.userData.kind = channel.kind;
  return mesh;
};

export function buildCubeGroup(type: CubeTypeId, orientation: Orientation): THREE.Group {
  const group = new THREE.Group();
  const spec = getCube(type);
  group.userData = {
    type,
    drop: type === 11 ? "same-level-side" : type === 12 ? "lower-side" : undefined,
  };

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.98), BODY.clone());
  body.position.set(0.5, 0.5, 0.5);
  group.add(body);

  const grooves = effectiveGrooves(type, orientation);
  for (const groove of grooves.top) group.add(channelMesh(groove, orientation, true));
  for (const groove of grooves.bottom) group.add(channelMesh(groove, orientation, true));

  for (const tunnel of spec.tunnels) group.add(channelMesh(tunnel, orientation));

  if (spec.drop) {
    const drop = channelMesh(spec.drop, orientation);
    drop.userData.kind = "drop";
    group.add(drop);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), COLLECTOR.clone());
    hole.position.set(0.5, 0.995, 0.5);
    group.add(hole);
  }

  if (type === "MK") {
    const opening = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16), COLLECTOR.clone());
    opening.position.set(0.5, 0.94, 0.5);
    group.add(opening);
    for (let index = 0; index < 3; index += 1) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), COLLECTOR.clone());
      ball.position.set(0.32 + index * 0.18, 0.98, 0.5);
      group.add(ball);
    }
  }

  return group;
}
