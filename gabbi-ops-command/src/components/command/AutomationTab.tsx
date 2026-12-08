"use client";

import { Bot, CheckCircle2, FileWarning, Loader2, Siren } from "lucide-react";
import { useState, useTransition } from "react";
import { resolveEscalation } from "@/app/command/actions";
import type { EscalationEvent } from "@/db/schema";
import { daysBetween, money, num, pct, shortDate } from "@/lib/format";
import { Badge, Button, Card, CardHeader, cx, StatusBadge } from "../ui";
import { useToast } from "./toast";
import type { DashboardData } from "./types";

export function AutomationTab({ data, canEdit }: { data: DashboardData; canEdit: boolean }) {
  const live = data.automation.filter((a) => a.status !== "Planned");
  const hours = live.reduce((a, w) => a + w.monthlyHoursSaved, 0);
  const fte = live.reduce((a, w) => a + w.fteEquivalent, 0);
  const maxHours = Math.max(1, ...data.automation.map((w) => w.monthlyHoursSaved));

  const spend = data.vendors.reduce((a, v) => a + v.annualSpend, 0);
  const rebates = data.vendors.reduce((a, v) => a + v.annualSpend * v.rebatePct, 0);
  const baaGaps = data.vendors.filter((v) => v.phiAccess && v.baaStatus !== "Executed").length;
  const renewalsSoon = data.vendors.filter((v) => daysBetween(data.asOf, v.msaRenewalDate) <= 45).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Ops hours saved / month" value={num(hours)} sub={`${live.length} live & pilot workflows`} />
        <Tile label="Headcount avoided" value={`${fte.toFixed(1)} FTE`} sub={`≈ ${money(fte * 145_000, { compact: true })}/yr loaded cost`} />
        <Tile label="PHI vendors missing BAA" value={String(baaGaps)} sub="Hard gate per SOP-09" tone={baaGaps ? "bad" : "ok"} />
        <Tile label="Vendor rebates captured" value={money(rebates, { compact: true })} sub={`${pct(spend ? rebates / spend : 0)} of ${money(spend, { compact: true })} spend`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.35fr]">
        <Card>
          <CardHeader icon={<Bot className="h-4 w-4" />} title="AI automation: hours & headcount saved" subtitle="Monthly hours absorbed by automation, by workflow" />
          <ul className="divide-y divide-line">
            {data.automation.map((w) => (
              <li key={w.id} className="px-4 py-2.5 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{w.name}</p>
                    <p className="text-[11px] text-ink-faint">
                      {w.function} · {pct(w.automationRate, 0)} automated · {w.fteEquivalent.toFixed(1)} FTE
                    </p>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ivory-deep">
                    <div
                      className={cx("h-full rounded-full", w.status === "Planned" ? "bg-violet/30" : "bg-violet")}
                      style={{ width: `${(w.monthlyHoursSaved / maxHours) * 100}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-xs font-semibold text-ink">{num(w.monthlyHoursSaved)} h</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            icon={<FileWarning className="h-4 w-4" />}
            title="Vendor Risk Management · BAA / MSA renewal register"
            subtitle={`${data.vendors.length} vendors · ${renewalsSoon} renewing ≤ 45 days or lapsed`}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-xs">
              <thead className="bg-ivory text-left text-[11px] uppercase tracking-wide text-ink-faint">
                <tr>
                  <th className="px-4 py-2 font-semibold">Vendor</th>
                  <th className="px-2 py-2 font-semibold">PHI</th>
                  <th className="px-2 py-2 font-semibold">BAA</th>
                  <th className="px-2 py-2 font-semibold">SOC 2</th>
                  <th className="px-2 py-2 font-semibold">MSA renewal</th>
                  <th className="px-2 py-2 text-right font-semibold">Spend</th>
                  <th className="px-4 py-2 text-right font-semibold">Rebate</th>
                </tr>
              </thead>
              <tbody>
                {data.vendors.map((v) => {
                  const d = daysBetween(data.asOf, v.msaRenewalDate);
                  return (
                    <tr key={v.id} className="border-t border-line align-top">
                      <td className="px-4 py-2">
                        <p className="font-semibold text-ink">{v.vendorName}</p>
                        <p className="text-[11px] text-ink-faint">{v.category} · {v.riskTier} risk</p>
                      </td>
                      <td className="px-2 py-2">{v.phiAccess ? <Badge tone="violet">PHI</Badge> : <span className="text-ink-faint">—</span>}</td>
                      <td className="px-2 py-2"><StatusBadge status={v.baaStatus} /></td>
                      <td className="px-2 py-2"><StatusBadge status={v.soc2Status} /></td>
                      <td className="px-2 py-2">
                        <p className="text-ink">{shortDate(v.msaRenewalDate)}</p>
                        <p className={cx("text-[11px] font-semibold", d < 0 ? "text-bad" : d <= 45 ? "text-warn" : "text-ink-faint")}>
                          {d < 0 ? `Lapsed ${-d}d ago` : `in ${d}d`}
                        </p>
                      </td>
                      <td className="px-2 py-2 text-right font-medium text-ink">{money(v.annualSpend, { compact: true })}</td>
                      <td className="px-4 py-2 text-right">
                        {v.rebatePct > 0 ? (
                          <>
                            <p className="font-semibold text-ok">{money(v.annualSpend * v.rebatePct, { compact: true })}</p>
                            <p className="text-[11px] text-ink-faint" title={v.rebateTerms ?? undefined}>{pct(v.rebatePct, 0)} volume</p>
                          </>
                        ) : (
                          <span className="text-ink-faint">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <EscalationLog events={data.escalations} canEdit={canEdit} />
    </div>
  );
}

function Tile({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "ok" | "bad" }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
      <p className={cx("mt-1 text-2xl font-bold", tone === "bad" ? "text-bad" : "text-ink")}>{value}</p>
      <p className="text-[11px] text-ink-faint">{sub}</p>
    </div>
  );
}

function EscalationLog({ events, canEdit }: { events: EscalationEvent[]; canEdit: boolean }) {
  const [showResolved, setShowResolved] = useState(true);
  const visible = showResolved ? events : events.filter((e) => e.status !== "Resolved");
  const open = events.filter((e) => e.status !== "Resolved").length;
  return (
    <Card>
      <CardHeader
        icon={<Siren className="h-4 w-4" />}
        title="Adverse event & escalation log"
        subtitle={`${open} open · linked to governing SOPs (HIPAA, clinical escalation, grievances)`}
        action={
          <label className="flex items-center gap-2 text-xs text-ink-soft">
            <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="accent-[#4c3fab]" />
            Show resolved
          </label>
        }
      />
      <ul className="divide-y divide-line">
        {visible.map((e) => (
          <EscalationRow key={e.id} event={e} canEdit={canEdit} />
        ))}
      </ul>
    </Card>
  );
}

function EscalationRow({ event: e, canEdit }: { event: EscalationEvent; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const resolve = () =>
    startTransition(async () => {
      const res = await resolveEscalation(e.id);
      if (res.ok) toast("ok", "Escalation resolved and logged.");
      else toast("bad", res.error);
    });
  return (
    <li className="grid gap-2 px-4 py-3 sm:grid-cols-[150px_1fr_auto] sm:items-start sm:px-5">
      <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-start">
        <StatusBadge status={e.severity} />
        <span className="text-[11px] font-semibold text-ink-soft">{e.eventType}</span>
      </div>
      <div>
        <p className="text-[13px] leading-snug text-ink">{e.summary}</p>
        <p className="mt-1 text-[11px] text-ink-faint">
          Reported {shortDate(e.reportedAt)} · Owner: {e.owner}
          {e.relatedSop && <> · <span className="font-semibold text-violet">{e.relatedSop}</span></>}
          {e.resolvedAt && <> · Resolved {shortDate(e.resolvedAt)}</>}
        </p>
      </div>
      <div className="flex items-center gap-2 sm:justify-end">
        <StatusBadge status={e.status} />
        {canEdit && e.status !== "Resolved" && (
          <Button size="sm" variant="secondary" onClick={resolve} disabled={pending}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Resolve
          </Button>
        )}
      </div>
    </li>
  );
}
