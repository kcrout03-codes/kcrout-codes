import "server-only";

export const DB_NOT_CONFIGURED = "DB_NOT_CONFIGURED";

export function jsonError(
  status: number,
  error: string,
  code?: string,
): Response {
  return Response.json({ error, ...(code ? { code } : {}) }, { status });
}

export function notConfigured(): Response {
  return jsonError(
    503,
    "DATABASE_URL is not configured — scenarios are stored in this browser instead.",
    DB_NOT_CONFIGURED,
  );
}

export function serverError(err: unknown): Response {
  console.error("[api/calculations]", err);
  const message = err instanceof Error ? err.message : "Unknown database error";
  const hint = /relation .*saved_calculations.* does not exist/i.test(message)
    ? " Run `npm run db:push` (or `npm run db:setup`) to create the table."
    : "";
  return jsonError(500, `Database error: ${message}.${hint}`);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
