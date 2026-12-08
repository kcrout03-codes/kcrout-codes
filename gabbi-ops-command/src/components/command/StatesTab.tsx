"use client";

import { CheckCircle2, CircleDashed, Clock3, Landmark, Stethoscope, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { pct } from "@/lib/format";
import { Badge, Card, CardHeader, cx, EmptyState, ProgressBar, StatusBadge } from "../ui";
import type { DashboardData } from "./types";

const READINESS_FILTERS = ["All", "Live", "Ready", "In Progress", "Blocked"] as const;

function StepIcon({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (["formed", "executed", "complete"].includes(s)) return <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden />;
  if (["in formation", "in negotiation", "in progress"].includes(s)) return <Clock3 className="h-4 w-4 text-warn" aria-hidden />;
  if (s === "not started") return <CircleDashed className="h-4 w-4 text-ink-faint" aria-hidden />;
  return <XCircle className="h-4 w-4 text-bad" aria-hidden />;
}

function Cell({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-soft">
      <StepIcon status={status} /> {status}
    </span>
  );
}

export function StatesTab({ data }: { data: DashboardData }) {
  const [filter, setFilter] = useState<(typeof READINESS_FILTERS)[number]>("All");
  const [stateFocus, setStateFocus] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: data.states.length };
    for (const s of data.states) c[s.launchReadiness] = (c[s.launchReadiness] ?? 0) + 1;
    return c;
  }, [data.states]);

  const states = filter === "All" ? data.states : data.states.filter((s) => s.launchReadiness === filter);
  const specialists = stateFocus ? data.specialists.filter((sp) => sp.licensedStates.includes(stateFocus)) : data.specialists;

  const active = data.specialists.filter((s) => s.status !== "Leave");
  const totalCase = active.reduce((a, s) => a + s.activeCaseload, 0);
  const totalCap = active.reduce((a, s) => a + s.maxCapacity, 0);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          icon={<Landmark className="h-4 w-4" />}
          title="State-by-state launch readiness"
          subtitle="PC entity · MSO management agreement · commercial payer credentialing · licensed breast specialists. Click a state to filter specialists."
          action={
            <div className="flex flex-wrap gap-1" role="group" aria-label="Launch readiness filter">
              {READINESS_FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cx(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    filter === f ? "bg-violet text-white" : "bg-ivory-deep text-ink-soft hover:text-ink",
                  )}
                >
                  {f} <span className="opacity-70">{counts[f] ?? 0}</span>
                </button>
              ))}
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-ivory text-left text-[11px] uppercase tracking-wide text-ink-faint">
              <tr>
                <th className="px-4 py-2 font-semibold">State</th>
                <th className="px-3 py-2 font-semibold">PC Entity</th>
                <th className="px-3 py-2 font-semibold">MSO Agreement</th>
                <th className="px-3 py-2 font-semibold">Payer Credentialing</th>
                <th className="px-3 py-2 text-right font-semibold">Specialists</th>
                <th className="px-3 py-2 font-semibold">CPOM Risk</th>
                <th className="px-3 py-2 font-semibold">Readiness</th>
                <th className="px-4 py-2 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody>
              {states.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setStateFocus(stateFocus === s.stateCode ? null : s.stateCode)}
                  className={cx("cursor-pointer border-t border-line transition-colors hover:bg-ivory", stateFocus === s.stateCode && "bg-violet-soft/50")}
                >
                  <td className="px-4 py-2.5">
                    <span className="mr-2 inline-grid h-6 w-8 place-items-center rounded bg-cloud text-[11px] font-bold text-cloud-ink">{s.stateCode}</span>
                    <span className="font-medium text-ink">{s.stateName}</span>
                  </td>
                  <td className="px-3 py-2.5"><Cell status={s.pcEntityStatus} /></td>
                  <td className="px-3 py-2.5"><Cell status={s.msoAgreementStatus} /></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Cell status={s.payerCredentialingStatus} />
                      <span className="text-[11px] text-ink-faint">{s.payersCredentialed}/{s.payersTargeted}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-ink">{s.licensedSpecialists}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={s.cpomRisk} /></td>
                  <td className="px-3 py-2.5"><StatusBadge status={s.launchReadiness} /></td>
                  <td className="max-w-[280px] px-4 py-2.5 text-xs text-ink-faint">{s.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {states.length === 0 && <div className="p-4"><EmptyState title="No states match this filter" /></div>}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<Stethoscope className="h-4 w-4" />}
          title="Breast specialist caseload utilization"
          subtitle={`${pct(totalCap ? totalCase / totalCap : 0, 0)} network utilization (${totalCase.toLocaleString()} / ${totalCap.toLocaleString()} active patients) · healthy band 75–90%`}
          action={
            stateFocus ? (
              <button onClick={() => setStateFocus(null)} className="rounded-full bg-violet-soft px-2.5 py-1 text-[11px] font-semibold text-violet">
                Licensed in {stateFocus} ✕
              </button>
            ) : null
          }
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
          {specialists.length === 0 && <EmptyState title={`No specialists licensed in ${stateFocus}`} body="This is a launch blocker — recruit or pursue IMLC / NLC licensure." />}
          {specialists.map((sp) => {
            const u = sp.maxCapacity ? sp.activeCaseload / sp.maxCapacity : 0;
            const tone = sp.status === "Leave" ? "violet" : u > 0.95 ? "bad" : u >= 0.75 ? "ok" : "warn";
            return (
              <div key={sp.id} className="rounded-lg border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {sp.fullName}, <span className="font-medium text-ink-soft">{sp.credential}</span>
                    </p>
                    <p className="text-[11px] text-ink-faint">{sp.specialty}</p>
                  </div>
                  <StatusBadge status={sp.status} />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <ProgressBar value={u * 100} tone={tone} />
                  <span className={cx("w-11 text-right text-xs font-bold", tone === "bad" ? "text-bad" : "text-ink")}>{pct(u, 0)}</span>
                </div>
                <p className="mt-1 text-[11px] text-ink-faint">
                  {sp.activeCaseload} / {sp.maxCapacity} patients{u > 0.95 && sp.status !== "Leave" ? " · rebalance panel" : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {sp.licensedStates.map((st) => (
                    <Badge key={st} tone={st === stateFocus ? "violet" : "cloud"} className="px-1.5">
                      {st}
                    </Badge>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
