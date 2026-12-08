import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

let dbPromise: Promise<Database> | null = null;

async function createDb(): Promise<Database> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new DatabaseConfigError(
      "DATABASE_URL is not set. Add your Neon Postgres connection string to .env.local (see .env.example).",
    );
  }

  // Local-only escape hatch: `DATABASE_URL=pglite:./.pglite` runs an in-process
  // Postgres (PGlite) so the app can be exercised without a Neon project.
  if (url.startsWith("pglite:")) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    const dir = url.slice("pglite:".length) || undefined;
    const client = new PGlite(dir);
    return drizzlePglite(client, { schema }) as unknown as Database;
  }

  return drizzleNeon(neon(url), { schema }) as unknown as Database;
}

/** Lazily-initialised, process-wide Drizzle client (Neon HTTP driver). */
export function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = createDb().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export { schema };
