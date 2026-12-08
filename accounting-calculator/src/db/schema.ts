import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  check,
} from "drizzle-orm/pg-core";
import { MODULE_TYPES, type ModuleType } from "../types/accounting";

/**
 * saved_calculations — one row per saved calculator scenario.
 * inputs_json holds the exact calculator inputs (rates as decimals) so a
 * scenario reloads deterministically; results_json holds headline outputs.
 */
export const savedCalculations = pgTable(
  "saved_calculations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    moduleType: text("module_type").$type<ModuleType>().notNull(),
    title: text("title").notNull(),
    inputsJson: jsonb("inputs_json").$type<Record<string, unknown>>().notNull(),
    resultsJson: jsonb("results_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("saved_calculations_module_type_idx").on(
      table.moduleType,
      table.updatedAt,
    ),
    check(
      "saved_calculations_module_type_check",
      sql.raw(
        `module_type IN (${MODULE_TYPES.map((m) => `'${m}'`).join(", ")})`,
      ),
    ),
  ],
);

export type SavedCalculationRow = typeof savedCalculations.$inferSelect;
export type NewSavedCalculationRow = typeof savedCalculations.$inferInsert;
