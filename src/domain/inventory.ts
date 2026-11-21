import type { CubeTypeId, Project, SetProfile } from "../../shared/schema";
import type { ValidationError } from "./validation";

export const CUBE_TYPES: CubeTypeId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, "MK"];

export const SET_PROFILES: Record<SetProfile, Record<CubeTypeId, number>> = {
  standard54: {
    1: 23,
    2: 2,
    3: 4,
    4: 1,
    5: 2,
    6: 2,
    7: 3,
    8: 3,
    9: 2,
    10: 2,
    11: 6,
    12: 3,
    MK: 1,
  },
  standard50: {
    1: 19,
    2: 2,
    3: 4,
    4: 1,
    5: 2,
    6: 2,
    7: 3,
    8: 3,
    9: 2,
    10: 2,
    11: 6,
    12: 3,
    MK: 1,
  },
};

const emptyUsage = (): Record<CubeTypeId, number> => ({
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
  6: 0,
  7: 0,
  8: 0,
  9: 0,
  10: 0,
  11: 0,
  12: 0,
  MK: 0,
});

export function usage(project: Project): Record<CubeTypeId, number> {
  const result = emptyUsage();
  for (const placement of project.placements) {
    result[placement.type] += 1;
  }
  return result;
}

export function inventoryErrors(project: Project): ValidationError[] {
  const used = usage(project);
  const available = SET_PROFILES[project.setProfile];
  const errors: ValidationError[] = [];
  for (const type of CUBE_TYPES) {
    if (used[type] > available[type]) {
      errors.push({
        code: "inventory",
        cubeType: type,
        used: used[type],
        available: available[type],
        message: `Кубиков ${type === "MK" ? "MK" : type} больше, чем в наборе: ${used[type]} из ${available[type]}`,
      });
    }
  }
  return errors;
}
