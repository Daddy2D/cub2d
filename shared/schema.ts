import { z } from "zod";

export const GridSchema = z.union([
  z.object({ cols: z.literal(11), rows: z.union([z.literal(8), z.literal(15)]) }),
  z.object({ cols: z.literal(5), rows: z.literal(8) }),
]);

export const CubeTypeSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
  z.literal(8),
  z.literal(9),
  z.literal(10),
  z.literal(11),
  z.literal(12),
  z.literal("MK"),
]);

export const SideSchema = z.union([
  z.literal("N"),
  z.literal("E"),
  z.literal("S"),
  z.literal("W"),
]);

export const RotationSchema = z.union([
  z.literal(0),
  z.literal(90),
  z.literal(180),
  z.literal(270),
]);

export const CellSchema = z.object({
  col: z.number().int().min(1).max(11),
  row: z.number().int().min(1).max(15),
  level: z.number().int().min(1).max(6),
});

export const PlacementSchema = z.object({
  id: z.string().min(1),
  type: CubeTypeSchema,
  cell: CellSchema,
  rotation: RotationSchema,
  flipped: z.boolean(),
});

export const StartMarkerSchema = z.object({
  placementId: z.string().min(1),
  side: SideSchema,
});

export const SetProfileSchema = z.union([
  z.literal("standard54"),
  z.literal("standard50"),
]);

export const ProjectSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    lessonId: z.string().min(1).optional(),
    title: z.string(),
    authors: z.string(),
    date: z.string(),
    setProfile: SetProfileSchema,
    grid: GridSchema,
    placements: z.array(PlacementSchema),
    start: StartMarkerSchema.nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
    revision: z.number().int().min(0),
  })
  .superRefine((project, ctx) => {
    const ids = new Set<string>();
    const cells = new Set<string>();
    project.placements.forEach((placement, index) => {
      if (placement.cell.col > project.grid.cols) {
        ctx.addIssue({
          code: "custom",
          path: ["placements", index, "cell", "col"],
          message: "Колонка вне сетки",
        });
      }
      if (placement.cell.row > project.grid.rows) {
        ctx.addIssue({
          code: "custom",
          path: ["placements", index, "cell", "row"],
          message: "Ряд вне сетки",
        });
      }
      if (ids.has(placement.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["placements", index, "id"],
          message: "Повторяющийся id кубика",
        });
      }
      ids.add(placement.id);
      const cellKey = `${placement.cell.col}:${placement.cell.row}:${placement.cell.level}`;
      if (cells.has(cellKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["placements", index, "cell"],
          message: "В клетке уже стоит кубик",
        });
      }
      cells.add(cellKey);
    });
    if (project.start && !ids.has(project.start.placementId)) {
      ctx.addIssue({
        code: "custom",
        path: ["start", "placementId"],
        message: "Старт ссылается на несуществующий кубик",
      });
    }
  });

export const LessonSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  title: z.string(),
  date: z.string(),
  setProfile: SetProfileSchema,
  grid: GridSchema,
  createdAt: z.string(),
  archived: z.boolean(),
});

export type Grid = z.infer<typeof GridSchema>;
export type CubeTypeId = z.infer<typeof CubeTypeSchema>;
export type Side = z.infer<typeof SideSchema>;
export type Rotation = z.infer<typeof RotationSchema>;
export type Cell = z.infer<typeof CellSchema>;
export type Placement = z.infer<typeof PlacementSchema>;
export type StartMarker = z.infer<typeof StartMarkerSchema>;
export type SetProfile = z.infer<typeof SetProfileSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Lesson = z.infer<typeof LessonSchema>;

export interface ProjectSummary {
  id: string;
  title: string;
  authors: string;
  updatedAt: string;
  revision: number;
}
