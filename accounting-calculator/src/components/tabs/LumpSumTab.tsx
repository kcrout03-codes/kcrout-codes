"use client";

import { useMemo } from "react";
import { Card } from "@/components/shared/Card";
import {
  CurrencyField,
  NumberField,
  PercentField,
  SegmentedControl,
  SelectField,
} from "@/components/shared/Fields";
import { FormulaCard } from "@/components/shared/FormulaCard";
import { KpiCard, KpiGrid } from "@/components/shared/KpiCard";
import { DataTable } from "@/components/shared/DataTable";
import { TabLayout } from "@/components/shared/TabLayout";
import { TabToolbar } from "@/components/shared/TabToolbar";
import { ValidationWarnings } from "@/components/shared/ValidationWarnings";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { SERIES } from "@/components/charts/chartKit";
import { useSettings } from "@/components/providers/SettingsProvider";
import { useCalculator } from "@/hooks/useCalculator";
import type { CompoundingFrequency, ValuePoint } from "@/types/accounting";
import { calculateLumpSum, validateLumpSum } from "@/utils/tvm";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

export const COMPOUNDING_OPTIONS = [
  { value: 1, label: "Annual (m = 1)" },
  { value: 2, label: "Semi-annual (m = 2)" },
  { value: 4, label: "Quarterly (m = 4)" },
  { value: 12, label: "Monthly (m = 12)" },
  { value: 365, label: "Daily (m = 365)" },
] as const satisfies readonly { value: CompoundingFrequency; label: string }[];

export function LumpSumTab() {
  const calc = useCalculator("lump-sum");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const result = useMemo(() => calculateLumpSum(inputs), [inputs]);
  const warnings = useMemo(() => validateLumpSum(inputs), [inputs]);
  const solvingFv = inputs.solveFor === "fv";
  const n =
    inputs.periodMode === "years"
      ? `${inputs.years} × ${inputs.compounding}`
      : `${inputs.totalPeriods}`;

  const exportCsv = () =>
    downloadCsv(
      "lump-sum-timeline",
      toCsv<ValuePoint>(result.timeline, [
        { header: "Period", value: (r) => r.period },
        { header: "Value", value: (r) => r.value },
      ]),
    );

  return (
    <TabLayout
      title="Present & Future Value — Lump Sum"
      description="Single amount compounded at a nominal annual rate r with m compounding periods per year."
      toolbar={
        <TabToolbar
          calc={calc}
          onExportCsv={exportCsv}
          exportDisabled={!result.timeline.length}
        />
      }
      inputs={
        <>
          <SegmentedControl
            label="Solve for"
            value={inputs.solveFor}
            onChange={(v) => set("solveFor", v)}
            options={[
              { value: "fv", label: "Future Value" },
              { value: "pv", label: "Present Value" },
            ]}
          />
          <CurrencyField
            label={solvingFv ? "Present value (PV)" : "Future value (FV)"}
            value={inputs.amount}
            onChange={(v) => set("amount", v)}
          />
          <PercentField
            label="Annual nominal rate (r)"
            value={inputs.annualRate}
            onChange={(v) => set("annualRate", v)}
          />
          <SelectField
            label="Compounding frequency (m)"
            value={inputs.compounding}
            options={COMPOUNDING_OPTIONS}
            onChange={(v) => set("compounding", v)}
          />
          <SegmentedControl
            label="Time input"
            value={inputs.periodMode}
            onChange={(v) => set("periodMode", v)}
            options={[
              { value: "years", label: "Years (n)" },
              { value: "periods", label: "Total periods" },
            ]}
          />
          {inputs.periodMode === "years" ? (
            <NumberField
              label="Years (n)"
              value={inputs.years}
              onChange={(v) => set("years", v)}
              suffix="yrs"
            />
          ) : (
            <NumberField
              label="Total compounding periods (n × m)"
              value={inputs.totalPeriods}
              onChange={(v) => set("totalPeriods", v)}
            />
          )}
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <KpiGrid>
        <KpiCard
          label="Present value"
          value={formatCurrency(result.presentValue)}
          emphasis={!solvingFv}
        />
        <KpiCard
          label="Future value"
          value={formatCurrency(result.futureValue)}
          emphasis={solvingFv}
        />
        <KpiCard
          label="Interest earned"
          value={formatCurrency(result.totalInterest)}
        />
        <KpiCard
          label={solvingFv ? "Growth factor" : "Discount factor"}
          value={formatNumber(
            solvingFv ? result.growthFactor : result.discountFactor,
            rateDecimals,
          )}
          sublabel={`${formatNumber(result.totalPeriods, 2)} periods at ${formatPercent(result.ratePerPeriod, rateDecimals)}`}
        />
      </KpiGrid>
      <FormulaCard
        steps={[
          {
            label: "Rate per period",
            formula: "i = r / m",
            substitution: `${formatPercent(inputs.annualRate, rateDecimals)} / ${inputs.compounding}`,
            result: formatPercent(result.ratePerPeriod, rateDecimals),
          },
          {
            label: "Number of periods",
            formula:
              inputs.periodMode === "years" ? "N = n × m" : "N (entered)",
            substitution: n,
            result: formatNumber(result.totalPeriods, 2),
          },
          {
            label: "Compound factor",
            formula: "(1 + r/m)^(n·m)",
            substitution: `(1 + ${formatNumber(result.ratePerPeriod, rateDecimals + 2)})^${formatNumber(result.totalPeriods, 2)}`,
            result: formatNumber(result.growthFactor, rateDecimals),
          },
          solvingFv
            ? {
                label: "Future value",
                formula: "FV = PV × (1 + r/m)^(n·m)",
                substitution: `${formatCurrency(inputs.amount)} × ${formatNumber(result.growthFactor, rateDecimals)}`,
                result: formatCurrency(result.futureValue),
              }
            : {
                label: "Present value",
                formula: "PV = FV / (1 + r/m)^(n·m)",
                substitution: `${formatCurrency(inputs.amount)} / ${formatNumber(result.growthFactor, rateDecimals)}`,
                result: formatCurrency(result.presentValue),
              },
        ]}
      />
      <Card title="Growth of the lump sum">
        <TimeSeriesChart
          data={result.timeline}
          xKey="period"
          xLabel="Period"
          xFormatter={(v) => formatNumber(v, Number.isInteger(v) ? 0 : 1)}
          series={[{ key: "value", label: "Value", color: SERIES.s1 }]}
          curve="monotone"
          ariaLabel="Value of the lump sum by period"
        />
      </Card>
      <Card title="Value by period">
        <DataTable
          rows={result.timeline}
          rowKey={(r) => r.period}
          columns={[
            {
              key: "p",
              header: "Period",
              cell: (r) =>
                formatNumber(r.period, Number.isInteger(r.period) ? 0 : 2),
            },
            { key: "v", header: "Value", cell: (r) => formatCurrency(r.value) },
            {
              key: "i",
              header: "Cumulative interest",
              cell: (r) => formatCurrency(r.value - result.presentValue),
            },
          ]}
          caption="Lump sum value by period"
        />
      </Card>
    </TabLayout>
  );
}
