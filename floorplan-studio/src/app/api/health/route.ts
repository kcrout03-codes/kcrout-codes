import { sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DbStatus = "ok" | "unconfigured" | "error";

/** Lightweight liveness + DB connectivity probe. Never echoes connection details. */
export async function GET() {
  let db: DbStatus = "unconfigured";
  let dbLatencyMs: number | undefined;

  if (isDatabaseConfigured()) {
    const started = performance.now();
    try {
      await getDb().execute(sql`select 1`);
      db = "ok";
    } catch (err) {
      db = "error";
      console.error("[health] database check failed:", err instanceof Error ? err.message : err);
    }
    dbLatencyMs = Math.round(performance.now() - started);
  }

  const body = {
    status: db === "error" ? "degraded" : "ok",
    db,
    dbLatencyMs,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    env: process.env.VERCEL_ENV ?? "local",
    time: new Date().toISOString(),
  };
  return Response.json(body, {
    status: db === "error" ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
