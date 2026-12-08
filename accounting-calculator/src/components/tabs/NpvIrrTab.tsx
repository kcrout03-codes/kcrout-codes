"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Card } from "@/components/shared/Card";
import { NumberField, PercentField } from "@/components/shared/Fields";
import { FormulaCard } from "@/components/shared/FormulaCard";
import { KpiCard, KpiGrid } from "@/components/shared/KpiCard";
import { DataTable } from "@/components/shared/DataTable";
import { TabLayout } from "@/components/shared/TabLayout";
import { TabToolbar } from "@/components/shared/TabToolbar";
import { ValidationWarnings } from "@/components/shared/ValidationWarnings";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { SERIES, compactCurrency } from "@/components/charts/chartKit";
import { useSettings } from "@/components/providers/SettingsProvider";
import { useCalculator } from "@/hooks/useCalculator";
import { calculateNpvIrr, validateNpvIrr } from "@/utils/npvIrr";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

const MAX_ROWS = 200;

export function NpvIrrTab() {
  const calc = useCalculator("npv-irr");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const result = useMemo(() => calculateNpvIrr(inputs), [inputs]);
  const warnings = useMemo(() => validateNpvIrr(inputs), [inputs]);
  const { irr } = result;

  const setFlow = (index: number, value: number) =>
    set(
      "cashFlows",
      inputs.cashFlows.map((cf, i) => (i === index ? value : cf)),
    );

  const rows = inputs.cashFlows.map((cf, t) => ({
    period: t,
    cashFlow: cf,
    factor: 1 / Math.pow(1 + inputs.discountRate, t),
    pv: result.presentValues[t],
  }));

  const exportCsv = () =>
    downloadCsv(
      "npv-irr-cash-flows",
      toCsv(rows, [
        { header: "Period", value: (r) => r.period },
        { header: "Cash Flow", value: (r) => r.cashFlow },
        { header: "Discount Factor", value: (r) => r.factor },
        { header: "Present Value", value: (r) => r.pv },
      ]) +
        `\r\nNPV,${result.npv}\r\nIRR,${irr.irr ?? ""}\r\nIRR status,${irr.status}`,
    );

  const irrTone =
    irr.status === "unique"
      ? "text-emerald-700"
      : irr.status === "multiple"
        ? "text-amber-700"
        : "text-red-700";

  return (
    <TabLayout
      title="Net Present Value & IRR"
      description="Discount cash flows for periods 0…N. Period 0 is today and is not discounted."
      toolbar={<TabToolbar calc={calc} onExportCsv={exportCsv} />}
      inputs={
        <>
          <PercentField
            label="Discount rate per period"
            value={inputs.discountRate}
            onChange={(v) => set("discountRate", v)}
          />
          <div>
            <div className="mb-2 text-xs font-medium text-slate-700">
              Cash flows (outflows negative)
            </div>
            <ul className="space-y-2">
              {inputs.cashFlows.map((cf, t) => (
                <li
                  key={t}
                  className="grid grid-cols-[1fr_auto] items-end gap-2"
                >
                  <NumberField
                    label={`Period ${t}${t === 0 ? " (today)" : ""}`}
                    value={cf}
                    prefix="$"
                    onChange={(v) => setFlow(t, v)}
                  />
                  <button
                    type="button"
                    aria-label={`Remove period ${t}`}
                    disabled={inputs.cashFlows.length <= 2}
                    onClick={() =>
                      set(
                        "cashFlows",
                        inputs.cashFlows.filter((_, i) => i !== t),
                      )
                    }
                    className="mb-0.5 rounded-md border border-slate-300 p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={inputs.cashFlows.length >= MAX_ROWS}
              onClick={() => set("cashFlows", [...inputs.cashFlows, 0])}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden /> Add period{" "}
              {inputs.cashFlows.length}
            </button>
          </div>
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <KpiGrid>
        <KpiCard
          label="Net present value"
          value={formatCurrency(result.npv)}
          emphasis
          sublabel={
            Number.isFinite(result.npv)
              ? result.npv >= 0
                ? "Accept: NPV ≥ 0"
                : "Reject: NPV < 0"
              : undefined
          }
        />
        <KpiCard
          label="IRR"
          value={
            irr.irr === null ? "No IRR" : formatPercent(irr.irr, rateDecimals)
          }
          sublabel={<span className={irrTone}>{irr.message}</span>}
        />
        <KpiCard
          label="PV of inflows"
          value={formatCurrency(result.pvInflows)}
          sublabel={`PV of outflows ${formatCurrency(result.pvOutflows)}`}
        />
        <KpiCard
          label="Profitability index"
          value={
            result.profitabilityIndex === null
              ? "—"
              : formatNumber(result.profitabilityIndex, rateDecimals)
          }
          sublabel={`${irr.signChanges} sign change${irr.signChanges === 1 ? "" : "s"}`}
        />
      </KpiGrid>
      <FormulaCard
        steps={[
          {
            label: "Net present value",
            formula: "NPV = Σ CFₜ / (1 + r)ᵗ, t = 0…N",
            substitution: `r = ${formatPercent(inputs.discountRate, rateDecimals)}, N = ${inputs.cashFlows.length - 1}`,
            result: formatCurrency(result.npv),
          },
          {
            label: "Internal rate of return",
            formula: "Solve NPV(IRR) = 0",
            substitution:
              "Newton-Raphson inside sign-change brackets, bisection fallback",
            result:
              irr.irr === null ? "—" : formatPercent(irr.irr, rateDecimals),
          },
          ...(irr.roots.length > 1
            ? [
                {
                  label: "All IRRs found",
                  formula: irr.roots
                    .map((r) => formatPercent(r, rateDecimals))
                    .join(", "),
                },
              ]
            : []),
          {
            label: "Check",
            formula: "NPV at IRR",
            result:
              irr.irr === null
                ? "—"
                : formatCurrency(
                    calculateNpvIrr({ ...inputs, discountRate: irr.irr }).npv,
                    4,
                  ),
          },
        ]}
        footnote="Unlike Excel's NPV(), period 0 is not discounted. With more than one sign change, multiple IRRs can exist — rely on NPV."
      />
      <Card title="NPV profile">
        <TimeSeriesChart
          data={result.profile}
          xKey="rate"
          xLabel="Discount rate"
          xFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          yFormatter={compactCurrency}
          series={[{ key: "npv", label: "NPV", color: SERIES.s1 }]}
          referenceY={0}
          referenceX={
            irr.irr !== null &&
            irr.irr >= result.profile[0].rate &&
            irr.irr <= result.profile.at(-1)!.rate
              ? irr.irr
              : null
          }
          referenceXLabel={
            irr.irr !== null ? `IRR ${formatPercent(irr.irr, 2)}` : undefined
          }
          curve="monotone"
          ariaLabel="NPV as a function of the discount rate"
        />
      </Card>
      <Card title="Discounted cash flows">
        <DataTable
          rows={rows}
          rowKey={(r) => r.period}
          columns={[
            { key: "t", header: "Period", cell: (r) => r.period },
            {
              key: "cf",
              header: "Cash flow",
              cell: (r) => formatCurrency(r.cashFlow),
            },
            {
              key: "f",
              header: "Discount factor",
              cell: (r) => formatNumber(r.factor, rateDecimals),
            },
            {
              key: "pv",
              header: "Present value",
              cell: (r) => formatCurrency(r.pv),
            },
          ]}
          footer={
            <tr>
              <td className="px-3 py-2 text-left text-xs">NPV</td>
              <td />
              <td />
              <td className="px-3 py-2 text-right">
                {formatCurrency(result.npv)}
              </td>
            </tr>
          }
          caption="Discounted cash flows"
        />
      </Card>
    </TabLayout>
  );
}
