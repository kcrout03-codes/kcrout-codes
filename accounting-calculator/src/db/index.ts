import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

/** Reads DATABASE_URL, falling back to NEON_DATABASE_URL. */
export function getDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
  return url && url.trim().length > 0 ? url.trim() : undefined;
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl() !== undefined;
}

let cached: { url: string; db: Database } | null = null;

/**
 * Returns a Drizzle client over Neon's HTTP driver (ideal for serverless
 * Route Handlers on Vercel), or null when no connection string is set.
 */
export function getDb(): Database | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (cached?.url !== url) {
    cached = { url, db: drizzle(neon(url), { schema }) };
  }
  return cached.db;
}

export { schema };
