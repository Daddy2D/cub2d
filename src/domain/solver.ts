import type { Cell, Placement, Project, Side } from "../../shared/schema";
import { getCube } from "./catalog";
import { startSideFor } from "./orientation";
import { buildWorld } from "./world";
import type { Connection, World, WorldChannel, WorldPort } from "./world";
import type { Vec3 } from "./types";

export interface RouteSegment {
  kind: "groove" | "tunnel" | "drop" | "descent" | "surface";
  placementId?: string;
  path: Vec3[];
}

export interface RouteError {
  code: "fall" | "loop" | "dead-end" | "blocked" | "no-start" | "start-invalid" | "start-covered";
  message: string;
  placementId?: string;
  cell?: Cell;
}

export interface RouteResult {
  path: Vec3[];
  segments: RouteSegment[];
  touches: Record<string, number>;
  totalTouches: number;
  finish: { kind: "mk" | "surface"; cell?: Cell } | null;
  errors: RouteError[];
}

/**
 * The level whose sheet should show a route segment. A descending segment
 * belongs to the cube it runs through, even though its last point reaches the
 * level below.
 */
export function segmentLevel(segment: RouteSegment, project: Project): number {
  if (segment.placementId) {
    const placement = project.placements.find((p) => p.id === segment.placementId);
    if (placement) return placement.cell.level;
  }
  return Math.max(1, Math.ceil(segment.path[0]?.z ?? 1));
}

export function stateKey(placementId: string, channelId: string, direction: string): string {
  return `${placementId}:${channelId}:${direction}`;
}

export function visitedLoop(visited: Set<string>, key: string): boolean {
  return visited.has(key);
}

const emptyResult = (errors: RouteError[]): RouteResult => ({
  path: [],
  segments: [],
  touches: {},
  totalTouches: 0,
  finish: null,
  errors,
});

const distance = (a: Vec3, b: Vec3): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const orientPath = (path: Vec3[], entry: Vec3): Vec3[] => {
  if (path.length < 2) return path;
  return distance(path[0], entry) <= distance(path[path.length - 1], entry)
    ? path
    : [...path].reverse();
};

const neighborCell = (cell: Cell, side: Side, levelDelta = 0): Cell => {
  switch (side) {
    case "N":
      return { col: cell.col, row: cell.row - 1, level: cell.level + levelDelta };
    case "S":
      return { col: cell.col, row: cell.row + 1, level: cell.level + levelDelta };
    case "E":
      return { col: cell.col + 1, row: cell.row, level: cell.level + levelDelta };
    case "W":
      return { col: cell.col - 1, row: cell.row, level: cell.level + levelDelta };
  }
};

const sameCell = (a: Cell, b: Cell): boolean =>
  a.col === b.col && a.row === b.row && a.level === b.level;

const mkAt = (project: Project, cell: Cell): Placement | undefined =>
  project.placements.find((p) => p.type === "MK" && sameCell(p.cell, cell));

const isEmpty = (project: Project, cell: Cell): boolean =>
  !project.placements.some((p) => sameCell(p.cell, cell));

const addTouch = (
  touches: Record<string, number>,
  placementId: string,
  errors: RouteError[],
  project: Project,
): boolean => {
  const placement = project.placements.find((p) => p.id === placementId);
  if (!placement) return true;
  const next = (touches[placementId] ?? 0) + 1;
  if (next > getCube(placement.type).maxTouches) {
    errors.push({
      code: "loop",
      placementId,
      cell: placement.cell,
      message: "Слишком много касаний одного кубика — петля",
    });
    return false;
  }
  touches[placementId] = next;
  return true;
};

interface Traversal {
  path: Vec3[];
  exit: WorldPort | null;
  end: Vec3;
  kind: RouteSegment["kind"];
}

const traversalOf = (channel: WorldChannel, entry: WorldPort, placement: Placement): Traversal => {
  const origin = {
    x: placement.cell.col - 1,
    y: -placement.cell.row,
    z: placement.cell.level - 1,
  };
  const toWorld = (points: Vec3[]): Vec3[] =>
    points.map((p) => ({ x: p.x + origin.x, y: p.y + origin.y, z: p.z + origin.z }));
  const spec = channel.spec;
  const kind: RouteSegment["kind"] =
    spec.kind === "drop" ? "drop" : spec.kind === "tunnel" ? "tunnel" : "groove";
  if (spec.shape === "cross-arm" && channel.ports.length === 1) {
    const path = orientPath(toWorld(spec.path as Vec3[]), entry.point);
    return { path, exit: null, end: path[path.length - 1], kind };
  }
  if (spec.kind === "drop") {
    const path = toWorld(spec.path as Vec3[]);
    return { path, exit: channel.ports[0], end: path[path.length - 1], kind };
  }
  const other = channel.ports.find((p) => p.key !== entry.key) ?? null;
  const path = orientPath(toWorld(spec.path as Vec3[]), entry.point);
  return { path, exit: other, end: path[path.length - 1], kind };
};

const connectionFor = (
  connections: Map<string, Connection[]>,
  port: WorldPort,
  channelKind: WorldChannel["spec"]["kind"],
  hasExit: boolean,
): Connection | undefined => {
  const list = connections.get(port.key) ?? [];
  if (channelKind === "drop") {
    return list.find((c) => c.kind === "drop-tunnel" || c.kind === "drop-groove");
  }
  if (channelKind === "tunnel") {
    return list.find((c) => (hasExit ? c.kind === "descent" : c.kind === "tunnel"));
  }
  return list.find((c) => c.kind === "groove");
};

export function solve(project: Project): RouteResult {
  const start = project.start;
  if (!start) {
    return emptyResult([{ code: "no-start", message: "Старт не поставлен" }]);
  }
  const startPlacement = project.placements.find((p) => p.id === start.placementId);
  if (!startPlacement) {
    return emptyResult([{ code: "start-invalid", message: "Стартовый кубик не найден" }]);
  }
  if (startPlacement.type !== 11 && startPlacement.type !== 12) {
    return emptyResult([
      {
        code: "start-invalid",
        placementId: startPlacement.id,
        cell: startPlacement.cell,
        message: "Старт ставится только на кубик 11 или 12",
      },
    ]);
  }
  if (startPlacement.flipped) {
    return emptyResult([
      {
        code: "start-invalid",
        placementId: startPlacement.id,
        cell: startPlacement.cell,
        message: "Перевёрнутый кубик 11/12 не может быть стартом",
      },
    ]);
  }
  const above = project.placements.find(
    (p) =>
      p.cell.col === startPlacement.cell.col &&
      p.cell.row === startPlacement.cell.row &&
      p.cell.level === startPlacement.cell.level + 1,
  );
  if (above) {
    return emptyResult([
      {
        code: "start-covered",
        placementId: startPlacement.id,
        cell: startPlacement.cell,
        message: "Старт накрыт кубиком сверху",
      },
    ]);
  }

  const world = buildWorld(project);
  const startSide = startSideFor(startPlacement);
  const channels = world.byPlacement.get(startPlacement.id) ?? [];
  const startChannel = channels.find(
    (c) => c.spec.kind === "groove" && c.ports.some((p) => p.side === startSide),
  );
  const startPort = startChannel?.ports.find((p) => p.side === startSide);
  if (!startChannel || !startPort) {
    return emptyResult([
      {
        code: "start-invalid",
        placementId: startPlacement.id,
        cell: startPlacement.cell,
        message: "У стартового кубика нет выхода к сбросу",
      },
    ]);
  }

  const connections = new Map<string, Connection[]>();
  for (const connection of world.connections) {
    const list = connections.get(connection.from.key) ?? [];
    list.push(connection);
    connections.set(connection.from.key, list);
  }

  const touches: Record<string, number> = {};
  const segments: RouteSegment[] = [];
  const path: Vec3[] = [];
  const errors: RouteError[] = [];
  const visited = new Set<string>();

  const append = (points: Vec3[]): void => {
    for (const point of points) {
      const last = path[path.length - 1];
      if (!last || distance(last, point) > 1e-6) path.push(point);
    }
  };

  let currentChannel: WorldChannel = startChannel;
  let entryPort: WorldPort = startPort;

  for (let guard = 0; guard < 512; guard += 1) {
    if (currentChannel.blocked) {
      const blockedPlacement = project.placements.find((p) => p.id === currentChannel.placementId);
      errors.push({
        code: "blocked",
        placementId: currentChannel.placementId,
        cell: blockedPlacement?.cell,
        message: "Жёлоб закрыт кубиком без совпадающего нижнего жёлоба",
      });
      break;
    }
    const direction = currentChannel.spec.kind === "drop" ? "down" : entryPort.side;
    const key = stateKey(currentChannel.placementId, currentChannel.spec.id, direction);
    if (visitedLoop(visited, key)) {
      const loopPlacement = project.placements.find((p) => p.id === currentChannel.placementId);
      errors.push({
        code: "loop",
        placementId: currentChannel.placementId,
        cell: loopPlacement?.cell,
        message: "Маршрут зациклился",
      });
      break;
    }
    visited.add(key);

    if (currentChannel.spec.kind !== "drop") {
      if (!addTouch(touches, currentChannel.placementId, errors, project)) break;
      if (currentChannel.spec.kind === "groove" && currentChannel.coveredBy) {
        if (!addTouch(touches, currentChannel.coveredBy, errors, project)) break;
      }
    }

    const placement = project.placements.find((p) => p.id === currentChannel.placementId);
    if (!placement) {
      errors.push({ code: "dead-end", message: "Кубик не найден" });
      break;
    }
    const traversal = traversalOf(currentChannel, entryPort, placement);
    segments.push({
      kind: traversal.kind,
      placementId: currentChannel.placementId,
      path: traversal.path,
    });
    append(traversal.path);

    if (!traversal.exit) {
      const drop = (world.byPlacement.get(currentChannel.placementId) ?? []).find(
        (c) => c.spec.kind === "drop",
      );
      if (!drop) {
        errors.push({
          code: "dead-end",
          placementId: currentChannel.placementId,
          message: "Жёлоб заканчивается в центре без сброса",
        });
        break;
      }
      currentChannel = drop;
      entryPort = drop.ports[0];
      continue;
    }

    const levelDelta = currentChannel.spec.exit?.levelDelta ?? 0;
    const targetCell = neighborCell(placement.cell, traversal.exit.side, levelDelta);
    const mk = mkAt(project, targetCell);
    if (mk) {
      return {
        path,
        segments,
        touches,
        totalTouches: Object.values(touches).reduce((a, b) => a + b, 0),
        finish: { kind: "mk", cell: targetCell },
        errors,
      };
    }

    const connection = connectionFor(
      connections,
      traversal.exit,
      currentChannel.spec.kind,
      Boolean(currentChannel.spec.exit),
    );
    if (connection) {
      currentChannel = connection.to.channel;
      entryPort = connection.to;
      continue;
    }

    const smoothExit =
      currentChannel.spec.exit?.levelDelta === -1 &&
      (currentChannel.spec.kind === "drop" || currentChannel.spec.kind === "tunnel") &&
      targetCell.level >= 1;

    if ((currentChannel.spec.kind === "groove" || smoothExit) && isEmpty(project, targetCell)) {
      const dx = targetCell.col - placement.cell.col;
      const dy = -(targetCell.row - placement.cell.row);
      const end = {
        x: traversal.exit.point.x + dx * 0.5,
        y: traversal.exit.point.y + dy * 0.5,
        z: Math.max(0.5, targetCell.level - 0.5),
      };
      segments.push({ kind: "surface", path: [traversal.exit.point, end] });
      append([end]);
      return {
        path,
        segments,
        touches,
        totalTouches: Object.values(touches).reduce((a, b) => a + b, 0),
        finish: { kind: "surface", cell: targetCell },
        errors,
      };
    }

    errors.push({
      code: "fall",
      placementId: currentChannel.placementId,
      cell: targetCell,
      message: "Шарик падает: нет продолжения маршрута",
    });
    break;
  }

  if (errors.length === 0) {
    errors.push({ code: "loop", message: "Слишком длинный маршрут" });
  }

  return {
    path,
    segments,
    touches,
    totalTouches: Object.values(touches).reduce((a, b) => a + b, 0),
    finish: null,
    errors,
  };
}
