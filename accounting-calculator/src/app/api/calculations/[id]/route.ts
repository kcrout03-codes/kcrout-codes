import type { NextRequest } from "next/server";
import { getDb } from "@/db";
import {
  deleteCalculation,
  getCalculation,
  updateCalculation,
} from "@/db/calculations";
import {
  jsonError,
  notConfigured,
  readJson,
  serverError,
} from "@/lib/apiResponses";
import { isUuid, parseUpdatePayload } from "@/lib/validation";

type Ctx = RouteContext<"/api/calculations/[id]">;

async function resolveId(ctx: Ctx): Promise<string | null> {
  const { id } = await ctx.params;
  return isUuid(id) ? id : null;
}

/** GET /api/calculations/:id */
export async function GET(_request: NextRequest, ctx: Ctx) {
  const db = getDb();
  if (!db) return notConfigured();
  const id = await resolveId(ctx);
  if (!id) return jsonError(400, "Invalid scenario id");
  try {
    const item = await getCalculation(db, id);
    return item
      ? Response.json({ item })
      : jsonError(404, "Scenario not found");
  } catch (err) {
    return serverError(err);
  }
}

/** PATCH /api/calculations/:id — update title, notes, inputs and/or results. */
export async function PATCH(request: NextRequest, ctx: Ctx) {
  const db = getDb();
  if (!db) return notConfigured();
  const id = await resolveId(ctx);
  if (!id) return jsonError(400, "Invalid scenario id");
  const parsed = parseUpdatePayload(await readJson(request));
  if (!parsed.ok) return jsonError(400, parsed.error);
  try {
    const item = await updateCalculation(db, id, parsed.value);
    return item
      ? Response.json({ item })
      : jsonError(404, "Scenario not found");
  } catch (err) {
    return serverError(err);
  }
}

/** DELETE /api/calculations/:id */
export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const db = getDb();
  if (!db) return notConfigured();
  const id = await resolveId(ctx);
  if (!id) return jsonError(400, "Invalid scenario id");
  try {
    const deleted = await deleteCalculation(db, id);
    return deleted
      ? new Response(null, { status: 204 })
      : jsonError(404, "Scenario not found");
  } catch (err) {
    return serverError(err);
  }
}
