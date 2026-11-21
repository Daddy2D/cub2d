import type { Cell, CubeTypeId } from "../../shared/schema";

export type ValidationCode =
  | "floating"
  | "inventory"
  | "no-start"
  | "start-invalid"
  | "start-covered"
  | "no-finish"
  | "fall"
  | "loop"
  | "dead-end"
  | "blocked";

export interface ValidationError {
  code: ValidationCode;
  message: string;
  placementId?: string;
  cubeType?: CubeTypeId;
  cell?: Cell;
  available?: number;
  used?: number;
}
