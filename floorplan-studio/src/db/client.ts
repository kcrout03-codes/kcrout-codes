import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Runtime DB client over Neon's HTTP driver using the POOLED connection string.
 * Stateless per query, which suits Vercel Functions (no socket to keep warm).
 * `server-only` makes any accidental import from a Client Component a build error.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

type Db = ReturnType<typeof createDb>;
let cached: Db | undefined;

function createDb(url: string) {
  return drizzle({ client: neon(url), schema });
}

export function getDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. See floorplan-studio/.env.example.");
  }
  cached ??= createDb(url);
  return cached;
}
