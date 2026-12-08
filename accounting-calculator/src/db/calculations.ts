/**
 * Data-access helpers for saved_calculations. Takes the Drizzle client as a
 * parameter so it is usable from Route Handlers and from CLI scripts alike.
 */
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { savedCalculations, type SavedCalculationRow } from "./schema";
import type {
  ModuleType,
  SaveCalculationPayload,
  SavedCalculation,
  UpdateCalculationPayload,
} from "../types/accounting";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = NeonHttpDatabase<any>;

export function toSavedCalculation(row: SavedCalculationRow): SavedCalculation {
  return {
    id: row.id,
    moduleType: row.moduleType,
    title: row.title,
    inputs: row.inputsJson as unknown as SavedCalculation["inputs"],
    results: row.resultsJson ?? {},
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listCalculations(
  db: Db,
  options: { moduleType?: ModuleType; search?: string; limit?: number } = {},
): Promise<SavedCalculation[]> {
  const filters = [];
  if (options.moduleType)
    filters.push(eq(savedCalculations.moduleType, options.moduleType));
  if (options.search)
    filters.push(ilike(savedCalculations.title, `%${options.search}%`));
  const rows = await db
    .select()
    .from(savedCalculations)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(savedCalculations.updatedAt))
    .limit(Math.min(options.limit ?? 100, 500));
  return rows.map(toSavedCalculation);
}

export async function getCalculation(
  db: Db,
  id: string,
): Promise<SavedCalculation | null> {
  const rows = await db
    .select()
    .from(savedCalculations)
    .where(eq(savedCalculations.id, id))
    .limit(1);
  return rows[0] ? toSavedCalculation(rows[0]) : null;
}

export async function createCalculation(
  db: Db,
  payload: SaveCalculationPayload,
  id?: string,
): Promise<SavedCalculation> {
  const [row] = await db
    .insert(savedCalculations)
    .values({
      ...(id ? { id } : {}),
      moduleType: payload.moduleType,
      title: payload.title,
      inputsJson: payload.inputs as unknown as Record<string, unknown>,
      resultsJson: payload.results,
      notes: payload.notes ?? "",
    })
    .returning();
  return toSavedCalculation(row);
}

/** Insert-or-replace by id (used by the idempotent seed). */
export async function upsertCalculation(
  db: Db,
  id: string,
  payload: SaveCalculationPayload,
): Promise<void> {
  const values = {
    id,
    moduleType: payload.moduleType,
    title: payload.title,
    inputsJson: payload.inputs as unknown as Record<string, unknown>,
    resultsJson: payload.results,
    notes: payload.notes ?? "",
  };
  await db
    .insert(savedCalculations)
    .values(values)
    .onConflictDoUpdate({
      target: savedCalculations.id,
      set: { ...values, updatedAt: sql`now()` },
    });
}

export async function updateCalculation(
  db: Db,
  id: string,
  patch: UpdateCalculationPayload,
): Promise<SavedCalculation | null> {
  const [row] = await db
    .update(savedCalculations)
    .set({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      ...(patch.inputs !== undefined
        ? { inputsJson: patch.inputs as unknown as Record<string, unknown> }
        : {}),
      ...(patch.results !== undefined ? { resultsJson: patch.results } : {}),
      updatedAt: sql`now()`,
    })
    .where(eq(savedCalculations.id, id))
    .returning();
  return row ? toSavedCalculation(row) : null;
}

export async function deleteCalculation(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .delete(savedCalculations)
    .where(eq(savedCalculations.id, id))
    .returning({ id: savedCalculations.id });
  return rows.length > 0;
}
