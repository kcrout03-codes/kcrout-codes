/**
 * Idempotent database helper.
 *
 *   npm run db:setup   create table + index + constraint if missing (no drizzle-kit needed)
 *   npm run db:seed    setup, then upsert one sample scenario per calculator
 *   npm run db:reset   setup, DELETE every saved scenario, then re-seed
 *
 * Re-running any command is safe: DDL uses IF NOT EXISTS and seed rows use
 * fixed UUIDs with ON CONFLICT DO UPDATE.
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { upsertCalculation } from "../src/db/calculations";
import * as schema from "../src/db/schema";
import { SAMPLE_INPUTS } from "../src/lib/samples";
import { summarizeResults } from "../src/lib/summaries";
import {
  MODULE_LABELS,
  MODULE_TYPES,
  type ModuleType,
} from "../src/types/accounting";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const SEED_IDS: Record<ModuleType, string> = {
  "lump-sum": "00000000-0000-4000-8000-000000000001",
  annuity: "00000000-0000-4000-8000-000000000002",
  loan: "00000000-0000-4000-8000-000000000003",
  depreciation: "00000000-0000-4000-8000-000000000004",
  "npv-irr": "00000000-0000-4000-8000-000000000005",
  bond: "00000000-0000-4000-8000-000000000006",
};

async function main() {
  const command = process.argv[2] ?? "seed";
  const url = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
  if (!url) {
    console.error(
      "✖ DATABASE_URL is not set. Add it to .env.local (see .env.example).",
    );
    process.exit(1);
  }
  const sql = neon(url);
  const db = drizzle(sql, { schema });

  console.log("→ Ensuring schema (idempotent)…");
  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;
  await sql`
    CREATE TABLE IF NOT EXISTS saved_calculations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      module_type text NOT NULL,
      title text NOT NULL,
      inputs_json jsonb NOT NULL,
      results_json jsonb NOT NULL DEFAULT '{}'::jsonb,
      notes text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT saved_calculations_module_type_check CHECK (
        module_type IN ('lump-sum', 'annuity', 'loan', 'depreciation', 'npv-irr', 'bond')
      )
    )`;
  await sql`
    CREATE INDEX IF NOT EXISTS saved_calculations_module_type_idx
      ON saved_calculations (module_type, updated_at)`;

  if (command === "setup") {
    console.log("✔ Schema ready.");
    return;
  }

  if (command === "reset") {
    const deleted = await sql`DELETE FROM saved_calculations RETURNING id`;
    console.log(`→ Reset: deleted ${deleted.length} scenario(s).`);
  }

  console.log("→ Seeding sample scenarios…");
  for (const moduleType of MODULE_TYPES) {
    const inputs = SAMPLE_INPUTS[moduleType];
    await upsertCalculation(db, SEED_IDS[moduleType], {
      moduleType,
      title: `Sample — ${MODULE_LABELS[moduleType]}`,
      inputs,
      results: summarizeResults(moduleType, inputs),
      notes:
        "Seeded example. Safe to edit or delete; `npm run db:seed` restores it.",
    });
    console.log(`  ✔ ${moduleType}`);
  }
  console.log("✔ Done.");
}

main().catch((err) => {
  console.error("✖", err instanceof Error ? err.message : err);
  process.exit(1);
});
