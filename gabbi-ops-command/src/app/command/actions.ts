"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { resetOperationalData } from "@/db/bootstrap";
import {
  escalationEvents,
  PARTNER_STAGES,
  partners,
  sopPlaybooks,
  sopRuns,
  type Partner,
  type SopRun,
} from "@/db/schema";
import { canEdit, getCurrentUser } from "@/lib/auth";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function requireEditor() {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("Your session has expired. Please log in again.");
  if (!canEdit(user)) throw new ActionError("Viewer accounts are read-only.");
  return user;
}

class ActionError extends Error {}

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    revalidatePath("/command");
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ActionError) return { ok: false, error: err.message };
    console.error("[command action]", err);
    return { ok: false, error: "Something went wrong saving to the database. Please retry." };
  }
}

/* ------------------------------ Partners --------------------------------- */

export async function advancePartnerStage(partnerId: number): Promise<ActionResult<Partner>> {
  return run(async () => {
    await requireEditor();
    const db = await getDb();
    const [p] = await db.select().from(partners).where(eq(partners.id, partnerId)).limit(1);
    if (!p) throw new ActionError("Partner not found.");
    const idx = PARTNER_STAGES.indexOf(p.stage);
    if (idx < 0 || idx >= PARTNER_STAGES.length - 1) throw new ActionError(`${p.name} is already live.`);
    const [updated] = await db
      .update(partners)
      .set({ stage: PARTNER_STAGES[idx + 1], stageEnteredAt: new Date(), isStalled: false, bottleneckNote: null })
      .where(eq(partners.id, partnerId))
      .returning();
    return updated;
  });
}

export async function setPartnerBottleneck(partnerId: number, note: string | null): Promise<ActionResult<Partner>> {
  return run(async () => {
    await requireEditor();
    const trimmed = note?.trim() ?? "";
    const db = await getDb();
    const [updated] = await db
      .update(partners)
      .set({ isStalled: trimmed.length > 0, bottleneckNote: trimmed.length > 0 ? trimmed : null })
      .where(eq(partners.id, partnerId))
      .returning();
    if (!updated) throw new ActionError("Partner not found.");
    return updated;
  });
}

export interface NewPartnerInput {
  name: string;
  partnerType: string;
  state: string;
  coveredLives: number;
  contractArr: number;
  ehrSystem: string;
  executiveSponsor: string;
  owner: string;
  targetGoLive: string;
}

export async function launchNewPartner(input: NewPartnerInput): Promise<ActionResult<Partner>> {
  return run(async () => {
    await requireEditor();
    const name = input.name?.trim();
    const state = input.state?.trim().toUpperCase();
    if (!name || name.length < 3) throw new ActionError("Partner name is required.");
    if (!/^[A-Z]{2}$/.test(state ?? "")) throw new ActionError("State must be a 2-letter code.");
    if (!Number.isFinite(input.coveredLives) || input.coveredLives <= 0) throw new ActionError("Covered lives must be positive.");
    if (!Number.isFinite(input.contractArr) || input.contractArr <= 0) throw new ActionError("Contract ARR must be positive.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.targetGoLive)) throw new ActionError("Target go-live date is required.");
    const db = await getDb();
    const [created] = await db
      .insert(partners)
      .values({
        name,
        partnerType: input.partnerType || "Health System",
        state: state!,
        stage: PARTNER_STAGES[0],
        coveredLives: Math.round(input.coveredLives),
        contractArr: Math.round(input.contractArr),
        ehrSystem: input.ehrSystem?.trim() || "Epic",
        executiveSponsor: input.executiveSponsor?.trim() || "TBD",
        owner: input.owner?.trim() || "Implementation — Unassigned",
        targetGoLive: input.targetGoLive,
      })
      .returning();
    return created;
  });
}

/* ------------------------------ Escalations ------------------------------ */

export async function resolveEscalation(eventId: number): Promise<ActionResult> {
  return run(async () => {
    await requireEditor();
    const db = await getDb();
    await db
      .update(escalationEvents)
      .set({ status: "Resolved", resolvedAt: new Date() })
      .where(eq(escalationEvents.id, eventId));
    return undefined;
  });
}

/* ------------------------------ SOP engine ------------------------------- */

export async function kickOffSopRun(playbookId: number, subjectLabel: string): Promise<ActionResult<SopRun>> {
  return run(async () => {
    const user = await requireEditor();
    const subject = subjectLabel.trim();
    if (subject.length < 2) throw new ActionError("Enter a subject (clinician, partner, or audit cycle).");
    if (subject.length > 160) throw new ActionError("Subject must be 160 characters or fewer.");
    const db = await getDb();
    const [pb] = await db.select().from(sopPlaybooks).where(eq(sopPlaybooks.id, playbookId)).limit(1);
    if (!pb) throw new ActionError("SOP playbook not found.");
    const now = new Date();
    const [created] = await db
      .insert(sopRuns)
      .values({
        playbookId: pb.id,
        subjectLabel: subject,
        initiatedByName: user.fullName,
        initiatedByUserId: user.id,
        status: "active",
        stepState: pb.steps.map(() => false),
        startedAt: now,
        dueAt: new Date(now.getTime() + pb.slaHours * 3_600_000),
      })
      .returning();
    return created;
  });
}

export async function toggleSopStep(runId: number, stepIndex: number, checked: boolean): Promise<ActionResult<SopRun>> {
  return run(async () => {
    await requireEditor();
    if (!Number.isInteger(stepIndex) || stepIndex < 0) throw new ActionError("Invalid step.");
    const db = await getDb();
    // Atomic single-element JSONB update avoids lost writes when two operators tick boxes at once.
    const [patched] = await db
      .update(sopRuns)
      .set({
        stepState: sql`jsonb_set(${sopRuns.stepState}, ${`{${stepIndex}}`}::text[], ${checked ? "true" : "false"}::jsonb)`,
      })
      .where(sql`${sopRuns.id} = ${runId} AND jsonb_array_length(${sopRuns.stepState}) > ${stepIndex}`)
      .returning();
    if (!patched) throw new ActionError("SOP run or step not found.");
    const done = patched.stepState.every(Boolean);
    const [updated] = await db
      .update(sopRuns)
      .set({ status: done ? "completed" : "active", completedAt: done ? patched.completedAt ?? new Date() : null })
      .where(eq(sopRuns.id, runId))
      .returning();
    return updated;
  });
}

/* ------------------------------ Demo reset ------------------------------- */

export async function resetDemoData(): Promise<ActionResult<{ seeded: string[] }>> {
  return run(async () => {
    await requireEditor();
    const report = await resetOperationalData();
    return { seeded: report.seeded };
  });
}
