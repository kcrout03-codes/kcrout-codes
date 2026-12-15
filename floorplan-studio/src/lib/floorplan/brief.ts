/**
 * ProgramBrief — what the architect asks for. Stored verbatim as a snapshot on
 * every floor_plan_version so a version can always be traced to its brief.
 * Areas here are in the user's DISPLAY units (ft² or m²) as typed; convert
 * with `areaToSqM` before comparing against computed metrics.
 */
import { z } from "zod";
import { BuildingTypeSchema, RoomProgramSchema, ZoneSchema } from "./spec";
import { DisplayUnitsSchema } from "./units";

export const RoomRequirementSchema = z.object({
  name: z.string().min(1).max(80),
  program: RoomProgramSchema,
  count: z.number().int().min(1).max(20).default(1),
  /** Target area per room, in display units (ft² or m²). */
  targetArea: z.number().positive(),
  zone: ZoneSchema.optional(),
  requiresDaylight: z.boolean().default(false),
});
export type RoomRequirement = z.infer<typeof RoomRequirementSchema>;

export const AdjacencySchema = z.object({
  a: z.string().min(1),
  b: z.string().min(1),
  relation: z.enum(["adjacent", "near", "separate"]),
});
export type Adjacency = z.infer<typeof AdjacencySchema>;

export const ProgramBriefSchema = z.object({
  projectName: z.string().min(1).max(120),
  buildingType: BuildingTypeSchema,
  units: DisplayUnitsSchema,
  /** Target gross floor area, in display units. */
  targetTotalArea: z.number().positive(),
  levels: z.number().int().min(1).max(4).default(1),
  rooms: z.array(RoomRequirementSchema).min(1).max(40),
  /** Structured adjacencies (by requirement name). */
  adjacencies: z.array(AdjacencySchema).default([]),
  /** Free text: public/private zoning, circulation, daylight, site notes. */
  zoningNotes: z.string().max(4000).default(""),
  /** Optional footprint constraint, in display length units (ft or m). */
  maxFootprint: z
    .object({ width: z.number().positive(), depth: z.number().positive() })
    .optional(),
});
export type ProgramBrief = z.infer<typeof ProgramBriefSchema>;
export type ProgramBriefInput = z.input<typeof ProgramBriefSchema>;
