import type { NextRequest } from "next/server";
import { getDb } from "@/db";
import { createCalculation, listCalculations } from "@/db/calculations";
import {
  jsonError,
  notConfigured,
  readJson,
  serverError,
} from "@/lib/apiResponses";
import { isModuleType, parseSavePayload } from "@/lib/validation";

/**
 * GET /api/calculations?module=loan&q=search&limit=50
 * Always responds 200 with `persistence` so the client can show a status
 * indicator: "neon" when DATABASE_URL is set, "local" otherwise.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const db = getDb();
  if (!db) return Response.json({ persistence: "local", items: [] });

  const moduleParam = params.get("module");
  if (moduleParam && !isModuleType(moduleParam)) {
    return jsonError(400, `Unknown module "${moduleParam}"`);
  }
  const limit = Number(params.get("limit") ?? 100);

  try {
    const items = await listCalculations(db, {
      moduleType:
        moduleParam && isModuleType(moduleParam) ? moduleParam : undefined,
      search: params.get("q") ?? undefined,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 100,
    });
    return Response.json({ persistence: "neon", items });
  } catch (err) {
    return serverError(err);
  }
}

/** POST /api/calculations — save a new scenario. */
export async function POST(request: NextRequest) {
  const db = getDb();
  if (!db) return notConfigured();

  const parsed = parseSavePayload(await readJson(request));
  if (!parsed.ok) return jsonError(400, parsed.error);

  try {
    const item = await createCalculation(db, parsed.value);
    return Response.json({ item }, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}
