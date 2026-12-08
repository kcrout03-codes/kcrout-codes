import "server-only";
import { count, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { getDb, type Database } from "./index";
import { BOOTSTRAP_DDL } from "./ddl";
import * as s from "./schema";
import {
  automationSeed,
  daysAgo,
  escalationSeed,
  financialSeed,
  okrSeed,
  partnerSeed,
  sopPlaybookSeed,
  sopRunSeed,
  specialistSeed,
  stateSeed,
  vendorSeed,
} from "./seed-data";

let schemaReady: Promise<void> | null = null;

/** Create all tables if they do not exist. Cached per server instance. */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = await getDb();
      for (const ddl of BOOTSTRAP_DDL) {
        await db.execute(sql.raw(ddl));
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

async function isEmpty(db: Database, table: PgTable) {
  const [row] = await db.select({ n: count() }).from(table);
  return Number(row?.n ?? 0) === 0;
}

export interface SeedReport {
  seeded: string[];
  skipped: string[];
}

/** Idempotently seed every operational table that is currently empty. */
export async function seedIfEmpty(): Promise<SeedReport> {
  await ensureSchema();
  const db = await getDb();
  const report: SeedReport = { seeded: [], skipped: [] };

  const step = async (name: string, table: PgTable, insert: () => Promise<unknown>) => {
    if (await isEmpty(db, table)) {
      await insert();
      report.seeded.push(name);
    } else {
      report.skipped.push(name);
    }
  };

  await step("partners", s.partners, () => db.insert(s.partners).values(partnerSeed()));
  await step("state_compliance", s.stateCompliance, () => db.insert(s.stateCompliance).values(stateSeed));
  await step("specialists", s.specialists, () => db.insert(s.specialists).values(specialistSeed));
  await step("financial_metrics", s.financialMetrics, () => db.insert(s.financialMetrics).values(financialSeed()));
  await step("okrs", s.okrs, () => db.insert(s.okrs).values(okrSeed));
  await step("automation_workflows", s.automationWorkflows, () => db.insert(s.automationWorkflows).values(automationSeed));
  await step("vendors_compliance", s.vendorsCompliance, () => db.insert(s.vendorsCompliance).values(vendorSeed()));
  await step("escalation_events", s.escalationEvents, () => db.insert(s.escalationEvents).values(escalationSeed()));
  await step("sop_playbooks", s.sopPlaybooks, () => db.insert(s.sopPlaybooks).values(sopPlaybookSeed()));

  await step("sop_runs", s.sopRuns, async () => {
    const playbooks = await db
      .select({ id: s.sopPlaybooks.id, code: s.sopPlaybooks.code, steps: s.sopPlaybooks.steps, slaHours: s.sopPlaybooks.slaHours })
      .from(s.sopPlaybooks);
    const byCode = new Map(playbooks.map((p) => [p.code, p]));
    const rows = sopRunSeed.flatMap((r) => {
      const pb = byCode.get(r.code);
      if (!pb) return [];
      const stepState = pb.steps.map((_, i) => i < r.completedSteps);
      const startedAt = daysAgo(r.startedDaysAgo);
      const done = stepState.every(Boolean);
      return [
        {
          playbookId: pb.id,
          subjectLabel: r.subjectLabel,
          initiatedByName: r.initiatedByName,
          status: done ? "completed" : "active",
          stepState,
          startedAt,
          dueAt: new Date(startedAt.getTime() + pb.slaHours * 3_600_000),
          completedAt: done ? daysAgo(Math.max(r.startedDaysAgo - 3, 0)) : null,
        },
      ];
    });
    if (rows.length) await db.insert(s.sopRuns).values(rows);
  });

  return report;
}

/**
 * Wipe and re-seed all operational / SOP tables. `users` and `sessions` are
 * deliberately untouched so signed-in operators stay signed in.
 */
export async function resetOperationalData(): Promise<SeedReport> {
  await ensureSchema();
  const db = await getDb();
  await db.execute(
    sql.raw(
      `TRUNCATE TABLE "sop_runs", "sop_playbooks", "partners", "state_compliance", "specialists", "financial_metrics", "okrs", "automation_workflows", "vendors_compliance", "escalation_events" RESTART IDENTITY CASCADE`,
    ),
  );
  return seedIfEmpty();
}

let readyOnce: Promise<void> | null = null;

/** Schema + first-run seed, run once per server instance before reads. */
export function ensureReady(): Promise<void> {
  if (!readyOnce) {
    readyOnce = seedIfEmpty()
      .then(() => undefined)
      .catch((err) => {
        readyOnce = null;
        throw err;
      });
  }
  return readyOnce;
}
