"use client";

import { useMemo } from "react";
import { Card } from "@/components/shared/Card";
import {
  CurrencyField,
  NumberField,
  PercentField,
  SegmentedControl,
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
import type { AnnuityScheduleRow } from "@/types/accounting";
import {
  annuityAccumulationSchedule,
  calculateAnnuity,
  validateAnnuity,
} from "@/utils/tvm";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

export function AnnuityTab() {
  const calc = useCalculator("annuity");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const result = useMemo(() => calculateAnnuity(inputs), [inputs]);
  const warnings = useMemo(() => validateAnnuity(inputs), [inputs]);
  const isDue = inputs.type === "due";

  // Both timings side-by-side for the chart (same axis, same units).
  const chartData = useMemo(() => {
    const ordinary = annuityAccumulationSchedule({
      ...inputs,
      type: "ordinary",
    });
    const due = annuityAccumulationSchedule({ ...inputs, type: "due" });
    return [
      { period: 0, ordinary: 0, due: 0 },
      ...ordinary.map((row, i) => ({
        period: row.period,
        ordinary: row.endingBalance,
        due: due[i].endingBalance,
      })),
    ];
  }, [inputs]);

  const exportCsv = () =>
    downloadCsv(
      `annuity-${inputs.type}-schedule`,
      toCsv<AnnuityScheduleRow>(result.schedule, [
        { header: "Period", value: (r) => r.period },
        { header: "Beginning Balance", value: (r) => r.beginningBalance },
        { header: "Payment", value: (r) => r.payment },
        { header: "Interest", value: (r) => r.interest },
        { header: "Ending Balance", value: (r) => r.endingBalance },
      ]),
    );

  const factorTiming = isDue
    ? ` × (1 + ${formatNumber(inputs.ratePerPeriod, rateDecimals)})`
    : "";

  return (
    <TabLayout
      title="Annuities — Ordinary vs. Due"
      description="Level payments every period. Ordinary annuities pay at period end; annuities due pay at the start, so every payment earns one extra period of interest."
      toolbar={
        <TabToolbar
          calc={calc}
          onExportCsv={exportCsv}
          exportDisabled={!result.schedule.length}
        />
      }
      inputs={
        <>
          <SegmentedControl
            label="Annuity type"
            value={inputs.type}
            onChange={(v) => set("type", v)}
            options={[
              { value: "ordinary", label: "Ordinary (end)" },
              { value: "due", label: "Annuity due (begin)" },
            ]}
          />
          <CurrencyField
            label="Payment per period (PMT)"
            value={inputs.payment}
            onChange={(v) => set("payment", v)}
          />
          <PercentField
            label="Rate per period (i)"
            value={inputs.ratePerPeriod}
            onChange={(v) => set("ratePerPeriod", v)}
            hint="e.g. 6% / 12 = 0.5%"
          />
          <NumberField
            label="Number of periods (n)"
            value={inputs.periods}
            onChange={(v) => set("periods", v)}
          />
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <KpiGrid>
        <KpiCard
          label="Present value"
          value={formatCurrency(result.presentValue)}
          emphasis
          sublabel={isDue ? "Annuity due" : "Ordinary annuity"}
        />
        <KpiCard
          label="Future value"
          value={formatCurrency(result.futureValue)}
          emphasis
        />
        <KpiCard
          label="Total payments"
          value={formatCurrency(result.totalPayments)}
        />
        <KpiCard
          label="Interest earned (FV)"
          value={formatCurrency(result.totalInterest)}
        />
      </KpiGrid>
      <FormulaCard
        steps={[
          {
            label: "PV factor (ordinary)",
            formula: "[1 − (1 + i)^−n] / i",
            substitution: `[1 − (1 + ${formatNumber(inputs.ratePerPeriod, rateDecimals)})^−${inputs.periods}] / ${formatNumber(inputs.ratePerPeriod, rateDecimals)}`,
            result: formatNumber(result.pvFactor, rateDecimals),
          },
          {
            label: "FV factor (ordinary)",
            formula: "[(1 + i)^n − 1] / i",
            result: formatNumber(result.fvFactor, rateDecimals),
          },
          {
            label: "Timing adjustment",
            formula: isDue ? "Annuity due × (1 + i)" : "Ordinary × 1",
            result: formatNumber(result.timingMultiplier, rateDecimals),
          },
          {
            label: "Present value",
            formula: `PV = PMT × PV factor${isDue ? " × (1 + i)" : ""}`,
            substitution: `${formatCurrency(inputs.payment)} × ${formatNumber(result.pvFactor, rateDecimals)}${factorTiming}`,
            result: formatCurrency(result.presentValue),
          },
          {
            label: "Future value",
            formula: `FV = PMT × FV factor${isDue ? " × (1 + i)" : ""}`,
            substitution: `${formatCurrency(inputs.payment)} × ${formatNumber(result.fvFactor, rateDecimals)}${factorTiming}`,
            result: formatCurrency(result.futureValue),
          },
        ]}
        footnote={`Rate per period ${formatPercent(inputs.ratePerPeriod, rateDecimals)}. When i = 0 both factors equal n.`}
      />
      <Card title="Accumulated balance — ordinary vs. due">
        <TimeSeriesChart
          data={chartData}
          xKey="period"
          xLabel="Period"
          series={[
            { key: "ordinary", label: "Ordinary annuity", color: SERIES.s1 },
            { key: "due", label: "Annuity due", color: SERIES.s2 },
          ]}
          ariaLabel="Accumulated annuity balance by period"
        />
      </Card>
      <Card
        title={`Accumulation schedule (${isDue ? "annuity due" : "ordinary annuity"})`}
      >
        <DataTable
          rows={result.schedule}
          rowKey={(r) => r.period}
          columns={[
            { key: "p", header: "Period", cell: (r) => r.period },
            {
              key: "b",
              header: "Beginning balance",
              cell: (r) => formatCurrency(r.beginningBalance),
            },
            {
              key: "pm",
              header: "Payment",
              cell: (r) => formatCurrency(r.payment),
            },
            {
              key: "i",
              header: "Interest",
              cell: (r) => formatCurrency(r.interest),
            },
            {
              key: "e",
              header: "Ending balance",
              cell: (r) => formatCurrency(r.endingBalance),
            },
          ]}
          caption="Annuity accumulation schedule"
        />
      </Card>
    </TabLayout>
  );
}
