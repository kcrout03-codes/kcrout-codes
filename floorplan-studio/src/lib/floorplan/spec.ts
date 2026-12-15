/**
 * FloorPlanSpec — the single source of truth for a schematic plan.
 *
 * Conventions
 * - All lengths/coordinates are millimetres (see ./units.ts).
 * - Plan coordinates: +x to the east (right), +y to the north (up the page).
 *   The SVG renderer flips y; nothing else should.
 * - Room polygons are simple (non self-intersecting), listed counter-clockwise,
 *   and are drawn to the wall CENTRELINES. Net (clear) areas subtract half the
 *   bounding wall thicknesses — see the metrics module.
 * - Doors and windows are hosted on a wall and positioned by `offset`, the
 *   distance in mm from the wall's `start` point to the opening's near edge.
 * - IDs are stable strings, unique within a spec (e.g. "w-3", "r-kitchen").
 *
 * The Zod schemas double as runtime validation for LLM output and as the
 * source of a JSON Schema for structured generation (`z.toJSONSchema`).
 */
import { z } from "zod";
import { DisplayUnitsSchema } from "./units";

export const SPEC_SCHEMA_VERSION = 1 as const;

const Id = z.string().min(1).max(64);
/** Millimetres. */
const Mm = z.number().finite();
const PositiveMm = z.number().finite().positive();

export const PointSchema = z.object({ x: Mm, y: Mm });
export type Point = z.infer<typeof PointSchema>;

export const BuildingTypeSchema = z.enum([
  "single_family_home",
  "adu",
  "small_studio",
  "clinic",
  "small_office",
  "retail",
  "other",
]);
export type BuildingType = z.infer<typeof BuildingTypeSchema>;

export const ZoneSchema = z.enum(["public", "private", "service", "circulation"]);
export type Zone = z.infer<typeof ZoneSchema>;

export const RoomProgramSchema = z.enum([
  "living",
  "dining",
  "kitchen",
  "bedroom",
  "bathroom",
  "powder_room",
  "laundry",
  "storage",
  "closet",
  "office",
  "studio",
  "entry",
  "hall",
  "stair",
  "garage",
  "mechanical",
  "reception",
  "waiting",
  "exam_room",
  "consult_room",
  "staff_room",
  "workroom",
  "other",
]);
export type RoomProgram = z.infer<typeof RoomProgramSchema>;

export const WallSchema = z.object({
  id: Id,
  start: PointSchema,
  end: PointSchema,
  /** Total wall thickness, centred on the start→end line. */
  thickness: PositiveMm,
  kind: z.enum(["exterior", "interior", "partition"]),
  /** Optional; defaults to the level's floorToCeiling. */
  height: PositiveMm.optional(),
});
export type Wall = z.infer<typeof WallSchema>;

export const RoomSchema = z.object({
  id: Id,
  name: z.string().min(1).max(80),
  program: RoomProgramSchema,
  zone: ZoneSchema,
  /** Centreline polygon, ≥3 vertices, counter-clockwise, not closed (first ≠ last). */
  polygon: z.array(PointSchema).min(3),
  /** Brief target in m², carried through so mismatches can be checked. */
  targetAreaSqM: z.number().positive().optional(),
  /** Minimum clear width in mm the brief asked for (e.g. 900 for a hall). */
  minClearWidth: PositiveMm.optional(),
  requiresDaylight: z.boolean().optional(),
  notes: z.string().max(500).optional(),
});
export type Room = z.infer<typeof RoomSchema>;

export const DoorSchema = z.object({
  id: Id,
  wallId: Id,
  /** mm from wall.start to the door's near jamb. */
  offset: Mm.nonnegative(),
  /** Clear leaf width in mm. */
  width: PositiveMm,
  kind: z.enum(["swing", "double_swing", "sliding", "pocket", "bifold", "cased_opening"]),
  /** Which jamb carries the hinge, relative to wall start→end. Ignored for non-swing kinds. */
  hinge: z.enum(["start", "end"]).default("start"),
  /** Side the leaf swings into, looking from wall.start toward wall.end. */
  swingSide: z.enum(["left", "right"]).default("left"),
  /** Room ids (or "exterior") on either side; used for reachability. */
  connects: z.tuple([Id, Id]).optional(),
});
export type Door = z.infer<typeof DoorSchema>;

export const WindowSchema = z.object({
  id: Id,
  wallId: Id,
  offset: Mm.nonnegative(),
  width: PositiveMm,
  sillHeight: Mm.nonnegative().default(900),
  headHeight: PositiveMm.default(2100),
  kind: z.enum(["fixed", "casement", "sliding", "awning", "double_hung", "storefront"]).default("casement"),
});
export type Window = z.infer<typeof WindowSchema>;

export const LabelSchema = z.object({
  id: Id,
  text: z.string().min(1).max(200),
  position: PointSchema,
  kind: z.enum(["room", "note", "title"]).default("note"),
  /** Degrees, counter-clockwise. */
  rotation: z.number().default(0),
  /** If set, the label follows this room's centroid instead of `position`. */
  roomId: Id.optional(),
});
export type Label = z.infer<typeof LabelSchema>;

export const DimensionSchema = z.object({
  id: Id,
  start: PointSchema,
  end: PointSchema,
  /** Perpendicular offset of the dimension line from the measured points, mm. */
  offset: Mm.default(600),
});
export type Dimension = z.infer<typeof DimensionSchema>;

export const LevelSchema = z.object({
  id: Id,
  name: z.string().min(1).max(40),
  /** Finished floor elevation relative to project datum, mm. */
  elevation: Mm.default(0),
  floorToCeiling: PositiveMm.default(2700),
  walls: z.array(WallSchema),
  rooms: z.array(RoomSchema),
  doors: z.array(DoorSchema).default([]),
  windows: z.array(WindowSchema).default([]),
  labels: z.array(LabelSchema).default([]),
  dimensions: z.array(DimensionSchema).default([]),
});
export type Level = z.infer<typeof LevelSchema>;

export const FloorPlanSpecSchema = z.object({
  schemaVersion: z.literal(SPEC_SCHEMA_VERSION),
  name: z.string().min(1).max(120),
  buildingType: BuildingTypeSchema,
  displayUnits: DisplayUnitsSchema,
  /** Planning grid module in mm, used for snapping in the editor. */
  gridModule: PositiveMm.default(300),
  /** Compass bearing of plan north, degrees clockwise from page-up. */
  northAngle: z.number().default(0),
  levels: z.array(LevelSchema).min(1),
  provenance: z
    .object({
      source: z.enum(["generated", "parametric", "manual", "imported"]),
      generationRunId: z.string().optional(),
      createdAt: z.iso.datetime().optional(),
    })
    .default({ source: "manual" }),
});
/** Parsed spec (defaults applied). */
export type FloorPlanSpec = z.infer<typeof FloorPlanSpecSchema>;
/** Spec as accepted on input (defaults optional) — e.g. raw LLM JSON. */
export type FloorPlanSpecInput = z.input<typeof FloorPlanSpecSchema>;

/**
 * Structural parse only. Referential integrity (wall ids exist, openings fit
 * on their wall, unique ids) is checked by `checkSpecIntegrity` so that the
 * editor can still load and display a spec that has fixable problems.
 */
export function parseFloorPlanSpec(input: unknown) {
  return FloorPlanSpecSchema.safeParse(input);
}

export interface IntegrityError {
  path: string;
  message: string;
}

/** Referential integrity checks that Zod alone can't express. */
export function checkSpecIntegrity(spec: FloorPlanSpec): IntegrityError[] {
  const errors: IntegrityError[] = [];
  const seen = new Set<string>();
  const claim = (id: string, path: string) => {
    if (seen.has(id)) errors.push({ path, message: `Duplicate id "${id}"` });
    seen.add(id);
  };

  spec.levels.forEach((level, li) => {
    const base = `levels[${li}]`;
    claim(level.id, `${base}.id`);
    const walls = new Map<string, Wall>();
    level.walls.forEach((w, i) => {
      claim(w.id, `${base}.walls[${i}].id`);
      walls.set(w.id, w);
      if (w.start.x === w.end.x && w.start.y === w.end.y) {
        errors.push({ path: `${base}.walls[${i}]`, message: `Wall "${w.id}" has zero length` });
      }
    });
    const roomIds = new Set<string>();
    level.rooms.forEach((r, i) => {
      claim(r.id, `${base}.rooms[${i}].id`);
      roomIds.add(r.id);
    });

    const checkHosted = (
      kind: "doors" | "windows",
      items: { id: string; wallId: string; offset: number; width: number }[],
    ) =>
      items.forEach((o, i) => {
        const path = `${base}.${kind}[${i}]`;
        claim(o.id, `${path}.id`);
        const wall = walls.get(o.wallId);
        if (!wall) {
          errors.push({ path: `${path}.wallId`, message: `Unknown wall "${o.wallId}"` });
          return;
        }
        const len = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
        if (o.offset + o.width > len + 1e-6) {
          errors.push({ path, message: `"${o.id}" extends past the end of wall "${wall.id}"` });
        }
      });
    checkHosted("doors", level.doors);
    checkHosted("windows", level.windows);

    level.doors.forEach((d, i) => {
      d.connects?.forEach((ref) => {
        if (ref !== "exterior" && !roomIds.has(ref)) {
          errors.push({ path: `${base}.doors[${i}].connects`, message: `Unknown room "${ref}"` });
        }
      });
    });
    level.labels.forEach((l, i) => {
      claim(l.id, `${base}.labels[${i}].id`);
      if (l.roomId && !roomIds.has(l.roomId)) {
        errors.push({ path: `${base}.labels[${i}].roomId`, message: `Unknown room "${l.roomId}"` });
      }
    });
    level.dimensions.forEach((d, i) => claim(d.id, `${base}.dimensions[${i}].id`));
  });

  return errors;
}
