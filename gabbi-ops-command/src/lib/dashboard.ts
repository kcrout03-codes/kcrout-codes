import "server-only";
import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureReady } from "@/db/bootstrap";
import * as s from "@/db/schema";

export async function getDashboardData() {
  await ensureReady();
  const db = await getDb();

  const [
    partners,
    states,
    specialists,
    financials,
    okrs,
    automation,
    vendors,
    escalations,
    playbooks,
    runs,
  ] = await Promise.all([
    db.select().from(s.partners).orderBy(asc(s.partners.id)),
    db.select().from(s.stateCompliance).orderBy(asc(s.stateCompliance.stateName)),
    db.select().from(s.specialists).orderBy(asc(s.specialists.id)),
    db.select().from(s.financialMetrics).orderBy(asc(s.financialMetrics.quarterIndex)),
    db.select().from(s.okrs).orderBy(asc(s.okrs.id)),
    db.select().from(s.automationWorkflows).orderBy(desc(s.automationWorkflows.monthlyHoursSaved)),
    db.select().from(s.vendorsCompliance).orderBy(asc(s.vendorsCompliance.msaRenewalDate)),
    db.select().from(s.escalationEvents).orderBy(desc(s.escalationEvents.reportedAt)),
    db.select().from(s.sopPlaybooks).orderBy(asc(s.sopPlaybooks.sortOrder)),
    db.select().from(s.sopRuns).orderBy(desc(s.sopRuns.startedAt)),
  ]);

  const now = Date.now();
  const latestActual = [...financials].reverse().find((f) => f.isActual) ?? financials[0];

  const live = partners.filter((p) => p.stage === "Live & Ramping");
  const inFlight = partners.filter((p) => p.stage !== "Live & Ramping");
  const activeSpecialists = specialists.filter((sp) => sp.status !== "Leave");
  const caseload = activeSpecialists.reduce((a, sp) => a + sp.activeCaseload, 0);
  const capacity = activeSpecialists.reduce((a, sp) => a + sp.maxCapacity, 0);

  const openEscalations = escalations.filter((e) => e.status !== "Resolved").length;
  const stalledPartners = partners.filter((p) => p.isStalled).length;
  const vendorFlags = vendors.filter(
    (v) => (v.phiAccess && v.baaStatus !== "Executed") || v.soc2Status === "Type II Expired",
  ).length;
  const overdueRuns = runs.filter((r) => r.status === "active" && new Date(r.dueAt).getTime() < now).length;

  const kpis = {
    arrRunRate: latestActual?.arr ?? 0,
    arrQuarterLabel: latestActual?.quarterLabel ?? "",
    pipelineArr: inFlight.reduce((a, p) => a + p.contractArr, 0),
    coveredLives: live.reduce((a, p) => a + p.coveredLives, 0),
    implementingLives: inFlight.reduce((a, p) => a + p.coveredLives, 0),
    specialistUtilization: capacity ? caseload / capacity : 0,
    overCapacitySpecialists: activeSpecialists.filter((sp) => sp.activeCaseload >= sp.maxCapacity).length,
    cleanClaimRate: latestActual?.cleanClaimRate ?? 0,
    openAlerts: openEscalations + stalledPartners + vendorFlags + overdueRuns,
    alertBreakdown: { openEscalations, stalledPartners, vendorFlags, overdueRuns },
  };

  return {
    /** Server timestamp used for all "days in stage / overdue" math so SSR and hydration agree. */
    asOf: now,
    kpis,
    partners,
    states,
    specialists,
    financials,
    okrs,
    automation,
    vendors,
    escalations,
    playbooks,
    runs,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
