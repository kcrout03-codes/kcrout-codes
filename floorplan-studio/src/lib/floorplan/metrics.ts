/**
 * Types for deterministic, computed outputs. These are derived from a spec
 * (never trusted from the LLM) and cached on floor_plan_versions.metrics.
 */
import { z } from "zod";

export const RoomMetricSchema = z.object({
  roomId: z.string(),
  name: z.string(),
  /** Centreline polygon area. */
  grossAreaSqM: z.number(),
  /** Clear area after subtracting half of the bounding wall thicknesses. */
  netAreaSqM: z.number(),
  targetAreaSqM: z.number().optional(),
  /** (net - target) / target, when a target exists. */
  deltaRatio: z.number().optional(),
});
export type RoomMetric = z.infer<typeof RoomMetricSchema>;

export const PlanMetricsSchema = z.object({
  rooms: z.array(RoomMetricSchema),
  /** Σ net area of non-circulation rooms. */
  netProgramAreaSqM: z.number(),
  /** Σ net area of circulation-zone rooms (halls, entries, stairs). */
  circulationAreaSqM: z.number(),
  /** Plan area occupied by walls. */
  wallAreaSqM: z.number(),
  /** Area inside the exterior face of exterior walls. */
  grossFloorAreaSqM: z.number(),
  targetTotalAreaSqM: z.number().optional(),
  /** (gross - target) / target. */
  totalDeltaRatio: z.number().optional(),
  /** circulation / gross. */
  circulationRatio: z.number(),
  /** netProgram / gross — the "efficiency" architects quote. */
  efficiencyRatio: z.number(),
});
export type PlanMetrics = z.infer<typeof PlanMetricsSchema>;

export const SanityIssueCodeSchema = z.enum([
  "ROOM_OVERLAP",
  "UNREACHABLE_ROOM",
  "NARROW_CLEARANCE",
  "AREA_MISMATCH",
  "TOTAL_AREA_MISMATCH",
  "OPENING_OFF_WALL",
  "OPENING_OVERLAP",
  "NO_DAYLIGHT",
  "NO_EXTERIOR_DOOR",
  "INTEGRITY",
]);
export type SanityIssueCode = z.infer<typeof SanityIssueCodeSchema>;

export const SanityIssueSchema = z.object({
  code: SanityIssueCodeSchema,
  severity: z.enum(["error", "warning", "info"]),
  message: z.string(),
  /** Ids of rooms/walls/openings to highlight in the plan view. */
  refs: z.array(z.string()).default([]),
  levelId: z.string().optional(),
});
export type SanityIssue = z.infer<typeof SanityIssueSchema>;
