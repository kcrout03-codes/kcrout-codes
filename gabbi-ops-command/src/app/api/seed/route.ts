import { NextResponse, type NextRequest } from "next/server";
import { resetOperationalData, seedIfEmpty } from "@/db/bootstrap";
import { canEdit, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

function errorResponse(err: unknown) {
  const message = err instanceof Error ? err.message : "Unknown error";
  console.error("[api/seed]", err);
  return NextResponse.json({ ok: false, error: message }, { status: 500 });
}

/**
 * GET/POST /api/seed — idempotently create the schema and seed any empty table.
 * POST /api/seed?reset=true — truncate & re-seed operational/SOP tables
 * (users + sessions preserved). Requires a signed-in, non-viewer operator.
 */
async function handle(req: NextRequest) {
  const reset = req.nextUrl.searchParams.get("reset") === "true";
  try {
    if (reset) {
      if (req.method !== "POST") {
        return NextResponse.json({ ok: false, error: "Use POST to reset demo data." }, { status: 405 });
      }
      const user = await getCurrentUser();
      if (!user || !canEdit(user)) {
        return NextResponse.json({ ok: false, error: "Sign in as an editor to reset demo data." }, { status: 401 });
      }
      const report = await resetOperationalData();
      return NextResponse.json({ ok: true, mode: "reset", ...report });
    }
    const report = await seedIfEmpty();
    return NextResponse.json({ ok: true, mode: "seed-if-empty", ...report });
  } catch (err) {
    return errorResponse(err);
  }
}

export const GET = handle;
export const POST = handle;
