import type { CubeTypeId, Placement, Project, Side } from "../../shared/schema";
import { getCube } from "./catalog";
import { effectiveGrooves, orientChannel, transformSide } from "./orientation";
import type { ChannelSpec, Vec3 } from "./types";

export interface WorldPort {
  key: string;
  placementId: string;
  channelKey: string;
  side: Side;
  surface: "top" | "bottom" | "mid";
  point: Vec3;
  kind: ChannelSpec["kind"];
  channel: WorldChannel;
}

export interface WorldChannel {
  key: string;
  placementId: string;
  spec: ChannelSpec;
  ports: WorldPort[];
  coveredBy?: string;
  blocked: boolean;
}

export interface Connection {
  kind: "groove" | "tunnel" | "cover" | "descent" | "drop-tunnel" | "drop-groove";
  from: WorldPort;
  to: WorldPort;
}

export interface World {
  channels: WorldChannel[];
  ports: WorldPort[];
  connections: Connection[];
  byPlacement: Map<string, WorldChannel[]>;
}

const round = (value: number): number => Math.round(value * 10000) / 10000;

export const pointKey = (p: Vec3): string =>
  `${round(p.x)}:${round(p.y)}:${round(p.z)}`;

const localSidePoint = (side: Side, surface: "top" | "bottom" | "mid"): Vec3 => {
  const z = surface === "top" ? 1 : surface === "bottom" ? 0 : 0.5;
  switch (side) {
    case "N":
      return { x: 0.5, y: 1, z };
    case "E":
      return { x: 1, y: 0.5, z };
    case "S":
      return { x: 0.5, y: 0, z };
    case "W":
      return { x: 0, y: 0.5, z };
  }
};

export function worldPoint(placement: Placement, local: Vec3): Vec3 {
  return {
    x: local.x + placement.cell.col - 1,
    y: local.y - placement.cell.row,
    z: local.z + placement.cell.level - 1,
  };
}

const opposite = (a: Side, b: Side): boolean =>
  (a === "N" && b === "S") ||
  (a === "S" && b === "N") ||
  (a === "E" && b === "W") ||
  (a === "W" && b === "E");

const channelKeyFor = (placementId: string, spec: ChannelSpec, surface: string): string =>
  `${placementId}:${spec.id}:${surface}`;

const makeChannel = (
  placement: Placement,
  spec: ChannelSpec,
  surface: "top" | "bottom" | "mid",
): WorldChannel => {
  const key = channelKeyFor(placement.id, spec, surface);
  const channel: WorldChannel = { key, placementId: placement.id, spec, ports: [], blocked: false };
  channel.ports = spec.ports.map((p) => {
    const local = localSidePoint(p.side, p.surface);
    return {
      key: `${key}:${p.side}:${p.surface}`,
      placementId: placement.id,
      channelKey: key,
      side: p.side,
      surface: p.surface,
      point: worldPoint(placement, local),
      kind: spec.kind,
      channel,
    };
  });
  return channel;
};

export function buildWorld(project: Project): World {
  const channels: WorldChannel[] = [];
  const byPlacement = new Map<string, WorldChannel[]>();

  for (const placement of project.placements) {
    const spec = getCube(placement.type);
    const grooves = effectiveGrooves(placement.type, placement);
    const placementChannels: WorldChannel[] = [];

    for (const groove of grooves.top) placementChannels.push(makeChannel(placement, groove, "top"));
    for (const groove of grooves.bottom) placementChannels.push(makeChannel(placement, groove, "bottom"));
    for (const tunnel of spec.tunnels) {
      placementChannels.push(makeChannel(placement, orientChannel(tunnel, placement), "mid"));
    }
    if (spec.drop) placementChannels.push(makeChannel(placement, orientChannel(spec.drop, placement), "top"));

    byPlacement.set(placement.id, placementChannels);
    channels.push(...placementChannels);
  }

  const ports = channels.flatMap((c) => c.ports);
  const portsByPoint = new Map<string, WorldPort[]>();
  for (const port of ports) {
    const key = pointKey(port.point);
    const list = portsByPoint.get(key) ?? [];
    list.push(port);
    portsByPoint.set(key, list);
  }

  const connections: Connection[] = [];

  const sameLevel = (a: WorldPort, b: WorldPort): boolean =>
    Math.abs(a.point.z - b.point.z) < 1e-6;

  for (const [key, atPoint] of portsByPoint) {
    if (atPoint.length < 2) continue;
    for (let i = 0; i < atPoint.length; i += 1) {
      for (let j = i + 1; j < atPoint.length; j += 1) {
        const a = atPoint[i];
        const b = atPoint[j];
        if (a.placementId === b.placementId) continue;
        if (!sameLevel(a, b)) continue;
        if (!opposite(a.side, b.side)) continue;
        if (a.kind === "groove" && b.kind === "groove" && a.surface === "top" && b.surface === "top") {
          connections.push({ kind: "groove", from: a, to: b });
        }
        if (a.kind === "tunnel" && b.kind === "tunnel" && a.surface === "mid" && b.surface === "mid") {
          connections.push({ kind: "tunnel", from: a, to: b });
        }
      }
    }
    void key;
  }

  // Cover every lower top groove with the cube directly above it.
  for (const lower of project.placements) {
    const upper = project.placements.find(
      (p) =>
        p.cell.col === lower.cell.col &&
        p.cell.row === lower.cell.row &&
        p.cell.level === lower.cell.level + 1,
    );
    if (!upper) continue;
    const lowerChannels = (byPlacement.get(lower.id) ?? []).filter(
      (c) => c.spec.kind === "groove" && c.spec.surface === "top",
    );
    const upperBottom = (byPlacement.get(upper.id) ?? []).filter(
      (c) => c.spec.kind === "groove" && c.spec.surface === "bottom",
    );
    for (const channel of lowerChannels) {
      channel.coveredBy = upper.id;
      const lowerPoints = channel.ports.map((p) => pointKey(p.point)).sort();
      const match = upperBottom.find((candidate) => {
        const upperPoints = candidate.ports.map((p) => pointKey(p.point)).sort();
        return lowerPoints.length === upperPoints.length && lowerPoints.every((p, i) => p === upperPoints[i]);
      });
      if (match) {
        channel.blocked = false;
        if (channel.ports[0] && match.ports[0]) {
          connections.push({ kind: "cover", from: channel.ports[0], to: match.ports[0] });
        }
      } else {
        channel.blocked = true;
      }
    }
  }

  // Descending tunnels 7–10, drop 11, drop 12.
  for (const channel of channels) {
    const exit = channel.spec.exit;
    if (!exit) continue;
    const placement = project.placements.find((p) => p.id === channel.placementId);
    if (!placement || placement.flipped) continue;
    const exitSide = transformSide(placement, exit.side);
    const exitPort = channel.ports.find((p) => p.side === exitSide);
    if (!exitPort) continue;
    const targetPoint = pointKey(exitPort.point);
    const candidates = (portsByPoint.get(targetPoint) ?? []).filter(
      (p) => p.placementId !== channel.placementId,
    );
    for (const candidate of candidates) {
      // The exit must meet the facing port of the neighbouring cube. Without
      // this check a drop also links to the same-side port across the border,
      // sending the route backwards.
      if (!opposite(exitPort.side, candidate.side)) continue;
      if (exit.target === "tunnel" && candidate.kind === "tunnel" && candidate.surface === "mid") {
        connections.push({ kind: "drop-tunnel", from: exitPort, to: candidate });
      }
      if (exit.target === "groove" && candidate.kind === "groove" && candidate.surface === "top") {
        connections.push({
          kind: channel.spec.kind === "drop" ? "drop-groove" : "descent",
          from: exitPort,
          to: candidate,
        });
      }
    }
  }

  for (const connection of [...connections]) {
    if (connection.kind === "groove" || connection.kind === "tunnel") {
      connections.push({ ...connection, from: connection.to, to: connection.from });
    }
  }

  connections.sort((a, b) => `${a.from.key}|${a.to.key}`.localeCompare(`${b.from.key}|${b.to.key}`));

  return { channels, ports, connections, byPlacement };
}

export function findConnections(world: World): Connection[] {
  return world.connections;
}
