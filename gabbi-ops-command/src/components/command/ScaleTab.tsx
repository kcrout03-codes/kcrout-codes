"use client";

import { Bot, Gauge, Target, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money, num, pct } from "@/lib/format";
import {
  automatedGrossMargin,
  automatedHeadcount,
  BASELINE_AUTOMATION_MULTIPLIER,
  laborCogsShare,
  LOADED_COST_PER_FTE,
} from "@/lib/model";
import { Card, CardHeader, ProgressBar, StatusBadge, statusTone } from "../ui";
import type { DashboardData } from "./types";

// Validated 2-series palette (violet ↔ burnt orange; CVD ΔE ≥ 27). Manual is also dashed.
const C_AUTO = "#4c3fab";
const C_MANUAL = "#c2621a";
const AXIS = { fontSize: 11, fill: "#8a869a" };
const GRID = "#efebe5";

const tooltipStyle = {
  contentStyle: { borderRadius: 10, border: "1px solid #e8e3dc", fontSize: 12, boxShadow: "0 8px 24px -12px rgba(28,26,41,0.25)" },
  labelStyle: { fontWeight: 600, color: "#1c1a29" },
};

export function ScaleTab({ data }: { data: DashboardData }) {
  const [multiplier, setMultiplier] = useState(BASELINE_AUTOMATION_MULTIPLIER);

  const series = useMemo(
    () =>
      data.financials.map((f) => ({
        quarter: f.quarterLabel,
        isActual: f.isActual,
        arrM: f.arr / 1_000_000,
        manual: f.manualHeadcount,
        automated: automatedHeadcount(f.manualHeadcount, multiplier),
        gmManual: f.grossMarginManual * 100,
        gmAuto: automatedGrossMargin(f.grossMarginManual, laborCogsShare(f.quarterIndex), multiplier) * 100,
      })),
    [data.financials, multiplier],
  );

  const last = series[series.length - 1];
  const lastFin = data.financials[data.financials.length - 1];
  const current = [...data.financials].reverse().find((f) => f.isActual) ?? data.financials[0];

  if (!last || !lastFin || !current) {
    return <p className="text-sm text-ink-faint">No financial metrics found. Use Reset Demo Data to re-seed.</p>;
  }

  const fteSaved = last.manual - last.automated;
  const opexSaved = fteSaved * LOADED_COST_PER_FTE;
  const revPerFte = lastFin.arr / last.automated;

  return (
    <div className="space-y-5">
      {/* Multiplier control */}
      <Card>
        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-violet" />
              <h3 className="text-sm font-semibold text-ink">AI Triage Automation Multiplier</h3>
            </div>
            <p className="mt-1 text-xs text-ink-faint">
              How many patients one navigator can manage once AI risk triage, eligibility checks and result routing absorb the
              front door. 1.0× = today&apos;s manual model. Fixed overhead (32% of headcount) does not scale with volume.
            </p>
            <div className="mt-4 flex items-center gap-4">
              <input
                type="range"
                min={1}
                max={4}
                step={0.1}
                value={multiplier}
                onChange={(e) => setMultiplier(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[#4c3fab]"
                aria-label="AI triage automation multiplier"
              />
              <span className="w-16 rounded-lg bg-violet-soft px-2 py-1 text-center text-sm font-bold text-violet">{multiplier.toFixed(1)}×</span>
            </div>
            <div className="mt-1 flex justify-between text-[10px] font-medium text-ink-faint">
              <span>1.0× manual</span>
              <span>2.0× plan</span>
              <span>4.0× stretch</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <Stat label={`Headcount ${last.quarter}`} value={`${num(last.automated)}`} sub={`vs ${num(last.manual)} manual`} />
            <Stat label="FTEs avoided" value={num(fteSaved)} sub={`${money(opexSaved, { compact: true })}/yr OpEx`} />
            <Stat label={`Gross margin ${last.quarter}`} value={`${last.gmAuto.toFixed(1)}%`} sub={`vs ${last.gmManual.toFixed(1)}% manual`} />
            <Stat label="ARR per FTE" value={money(revPerFte, { compact: true })} sub={`vs ${money(lastFin.arr / last.manual, { compact: true })} manual`} />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            icon={<TrendingUp className="h-4 w-4" />}
            title="Headcount trajectory: Manual Ops vs. Automated Care Navigation"
            subtitle="16 quarters · Q1 '26 → Q4 '29 · total company FTEs"
          />
          <div className="h-[290px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 16, left: -4, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="quarter" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval={1} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} />
                <Tooltip {...tooltipStyle} formatter={(v, name) => [`${num(Number(v))} FTE`, name]} />
                <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                <Line name="Manual Ops (linear)" type="monotone" dataKey="manual" stroke={C_MANUAL} strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 5 }} />
                <Line name={`Automated (${multiplier.toFixed(1)}×)`} type="monotone" dataKey="automated" stroke={C_AUTO} strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={<Target className="h-4 w-4" />}
            title="ARR path to $100M"
            subtitle="Solid = actuals · light = plan"
          />
          <div className="h-[290px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 16, left: -4, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="quarter" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval={1} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={54} tickFormatter={(v) => `$${v}M`} />
                <Tooltip {...tooltipStyle} cursor={{ fill: "#f3efe9" }} formatter={(v) => [`$${Number(v).toFixed(1)}M`, "ARR"]} />
                <Bar dataKey="arrM" radius={[4, 4, 0, 0]} maxBarSize={28}>
                  {series.map((s) => (
                    <Cell key={s.quarter} fill={C_AUTO} fillOpacity={s.isActual ? 1 : 0.35} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <Card>
          <CardHeader icon={<Gauge className="h-4 w-4" />} title="Gross margin: Manual vs. Automated" subtitle="Recalculates with the multiplier" />
          <div className="h-[250px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 16, left: -4, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="quarter" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval={2} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} domain={[40, 90]} ticks={[40, 50, 60, 70, 80, 90]} tickFormatter={(v) => `${v}%`} />
                <Tooltip {...tooltipStyle} formatter={(v, name) => [`${Number(v).toFixed(1)}%`, name]} />
                <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                <Line name="Manual" type="monotone" dataKey="gmManual" stroke={C_MANUAL} strokeWidth={2} strokeDasharray="6 4" dot={false} />
                <Line name="Automated" type="monotone" dataKey="gmAuto" stroke={C_AUTO} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="RCM unit economics" subtitle={`Current (${current.quarterLabel}) vs. ${lastFin.quarterLabel} plan`} />
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5">
            <Metric label="CAC (enterprise)" now={money(current.cac, { compact: true })} target={money(lastFin.cac, { compact: true })} good={current.cac <= 180_000} />
            <Metric label="Gross margin" now={pct(current.grossMarginAutomated)} target={pct(lastFin.grossMarginAutomated)} good={current.grossMarginAutomated >= 0.6} />
            <Metric label="Days in A/R" now={`${current.daysInAr.toFixed(0)} d`} target={`${lastFin.daysInAr.toFixed(0)} d`} good={current.daysInAr <= 45} />
            <Metric label="Denial rate" now={pct(current.denialRate)} target={pct(lastFin.denialRate)} good={current.denialRate <= 0.08} />
          </div>
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[520px] text-xs">
              <thead className="bg-ivory text-left text-[11px] uppercase tracking-wide text-ink-faint">
                <tr>
                  <th className="px-4 py-2 font-semibold">Quarter</th>
                  <th className="px-3 py-2 text-right font-semibold">ARR</th>
                  <th className="px-3 py-2 text-right font-semibold">Clean claim</th>
                  <th className="px-3 py-2 text-right font-semibold">Denials</th>
                  <th className="px-3 py-2 text-right font-semibold">A/R days</th>
                  <th className="px-4 py-2 text-right font-semibold">CAC</th>
                </tr>
              </thead>
              <tbody>
                {data.financials.filter((_, i) => i % 3 === 0 || i === data.financials.length - 1).map((f) => (
                  <tr key={f.id} className="border-t border-line">
                    <td className="px-4 py-1.5 font-medium text-ink">
                      {f.quarterLabel} {f.isActual && <span className="ml-1 text-[10px] font-semibold text-ok">ACTUAL</span>}
                    </td>
                    <td className="px-3 py-1.5 text-right">{money(f.arr, { compact: true })}</td>
                    <td className="px-3 py-1.5 text-right">{pct(f.cleanClaimRate)}</td>
                    <td className="px-3 py-1.5 text-right">{pct(f.denialRate)}</td>
                    <td className="px-3 py-1.5 text-right">{f.daysInAr.toFixed(0)}</td>
                    <td className="px-4 py-1.5 text-right">{money(f.cac, { compact: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Quarterly OKRs" subtitle={`${data.okrs[0]?.quarterLabel ?? ""} company objectives`} />
        <div className="divide-y divide-line">
          {data.okrs.map((o) => {
            const tone = statusTone(o.status);
            return (
              <div key={o.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[1.3fr_1.6fr_0.9fr_150px_100px] sm:items-center sm:px-5">
                <p className="text-sm font-semibold text-ink">{o.objective}</p>
                <p className="text-xs text-ink-soft">{o.keyResult}</p>
                <p className="text-xs text-ink-faint">{o.owner}</p>
                <div className="flex items-center gap-2">
                  <ProgressBar value={o.progress} tone={tone === "ok" ? "ok" : tone === "warn" ? "warn" : "bad"} />
                  <span className="w-9 text-right text-xs font-semibold text-ink">{o.progress}%</span>
                </div>
                <div className="sm:text-right">
                  <StatusBadge status={o.status} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg bg-ivory px-3 py-2.5">
      <p className="truncate text-[11px] font-medium text-ink-faint">{label}</p>
      <p className="text-lg font-bold text-ink">{value}</p>
      <p className="truncate text-[11px] text-ink-faint">{sub}</p>
    </div>
  );
}

function Metric({ label, now, target, good }: { label: string; now: string; target: string; good: boolean }) {
  return (
    <div className="rounded-lg border border-line px-3 py-2.5">
      <p className="text-[11px] font-medium text-ink-faint">{label}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-ink">
        {now}
        <span className={good ? "h-2 w-2 rounded-full bg-ok" : "h-2 w-2 rounded-full bg-warn"} aria-label={good ? "healthy" : "watch"} />
      </p>
      <p className="text-[11px] text-ink-faint">Plan: {target}</p>
    </div>
  );
}
