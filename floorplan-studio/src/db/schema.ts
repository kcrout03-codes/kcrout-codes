/**
 * Drizzle schema (Neon Postgres).
 *
 * - projects            one row per design project
 * - floor_plan_versions append-only history; "restore" writes a NEW version
 *                       copied from an older one (restored_from_version_id)
 * - generation_runs     audit/telemetry for each LLM layout request
 *
 * JSONB columns are typed with the domain types; they are validated with the
 * Zod schemas in src/lib/floorplan before being written.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type { FloorPlanSpec } from "@/lib/floorplan/spec";
import type { ProgramBrief } from "@/lib/floorplan/brief";
import type { PlanMetrics, SanityIssue } from "@/lib/floorplan/metrics";

export const buildingTypeEnum = pgEnum("building_type", [
  "single_family_home",
  "adu",
  "small_studio",
  "clinic",
  "small_office",
  "retail",
  "other",
]);
export const displayUnitsEnum = pgEnum("display_units", ["imperial", "metric"]);
export const versionSourceEnum = pgEnum("version_source", ["generated", "edited", "restored", "imported"]);
export const generationStatusEnum = pgEnum("generation_status", [
  "pending",
  "succeeded",
  "invalid_output", // model answered but output failed schema/integrity validation
  "failed", // provider/network error or timeout
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
};

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    buildingType: buildingTypeEnum("building_type").notNull(),
    displayUnits: displayUnitsEnum("display_units").notNull(),
    description: text("description"),
    ...timestamps,
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [index("projects_updated_at_idx").on(t.updatedAt)],
);

export const generationRuns = pgTable(
  "generation_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // e.g. "anthropic" | "parametric"
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    status: generationStatusEnum("status").notNull().default("pending"),
    brief: jsonb("brief").$type<ProgramBrief>().notNull(),
    /** Raw model output kept for debugging invalid_output runs. */
    rawOutput: jsonb("raw_output").$type<unknown>(),
    validationErrors: jsonb("validation_errors").$type<string[]>(),
    errorMessage: text("error_message"),
    latencyMs: integer("latency_ms"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    ...timestamps,
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("generation_runs_project_idx").on(t.projectId, t.createdAt)],
);

export const floorPlanVersions = pgTable(
  "floor_plan_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    source: versionSourceEnum("source").notNull(),
    briefSnapshot: jsonb("brief_snapshot").$type<ProgramBrief>().notNull(),
    spec: jsonb("spec").$type<FloorPlanSpec>().notNull(),
    /** Deterministic metrics computed server-side at save time. */
    metrics: jsonb("metrics").$type<PlanMetrics>().notNull(),
    sanityIssues: jsonb("sanity_issues").$type<SanityIssue[]>().notNull().default([]),
    notes: text("notes"),
    generationRunId: uuid("generation_run_id").references(() => generationRuns.id, {
      onDelete: "set null",
    }),
    restoredFromVersionId: uuid("restored_from_version_id").references(
      (): AnyPgColumn => floorPlanVersions.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("floor_plan_versions_project_version_uq").on(t.projectId, t.versionNumber),
    check("floor_plan_versions_version_positive", sql`${t.versionNumber} > 0`),
  ],
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type FloorPlanVersion = typeof floorPlanVersions.$inferSelect;
export type NewFloorPlanVersion = typeof floorPlanVersions.$inferInsert;
export type GenerationRun = typeof generationRuns.$inferSelect;
export type NewGenerationRun = typeof generationRuns.$inferInsert;
