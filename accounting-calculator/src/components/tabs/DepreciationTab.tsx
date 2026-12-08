"use client";

import { useMemo } from "react";
import { Card } from "@/components/shared/Card";
import {
  CurrencyField,
  NumberField,
  SelectField,
  Toggle,
} from "@/components/shared/Fields";
import { FormulaCard, type FormulaStep } from "@/components/shared/FormulaCard";
import { KpiCard, KpiGrid } from "@/components/shared/KpiCard";
import { DataTable } from "@/components/shared/DataTable";
import { TabLayout } from "@/components/shared/TabLayout";
import { TabToolbar } from "@/components/shared/TabToolbar";
import { ValidationWarnings } from "@/components/shared/ValidationWarnings";
import {
  TimeSeriesChart,
  type SeriesSpec,
} from "@/components/charts/TimeSeriesChart";
import { SERIES } from "@/components/charts/chartKit";
import { useSettings } from "@/components/providers/SettingsProvider";
import { useCalculator } from "@/hooks/useCalculator";
import type {
  DepreciationMethod,
  DepreciationScheduleRow,
  FirstYearConvention,
  MacrsClass,
} from "@/types/accounting";
import {
  DEPRECIATION_METHOD_LABELS,
  MACRS_HALF_YEAR_RATES,
  calculateDepreciation,
  firstYearFraction,
  validateDepreciation,
} from "@/utils/depreciation";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

const METHOD_OPTIONS = (
  Object.keys(DEPRECIATION_METHOD_LABELS) as DepreciationMethod[]
).map((m) => ({
  value: m,
  label: DEPRECIATION_METHOD_LABELS[m],
}));

const MACRS_OPTIONS = [
  { value: 3, label: "3-year property (4 recovery years)" },
  { value: 5, label: "5-year property (6 recovery years)" },
  { value: 7, label: "7-year property (8 recovery years)" },
  { value: 15, label: "15-year property (16 recovery years)" },
] as const satisfies readonly { value: MacrsClass; label: string }[];

const CONVENTION_OPTIONS = [
  { value: "full", label: "Full year in service" },
  { value: "half-year", label: "Half-year convention" },
  { value: "partial", label: "Partial year (months in service)" },
] as const satisfies readonly { value: FirstYearConvention; label: string }[];

export function DepreciationTab() {
  const calc = useCalculator("depreciation");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const isMacrs = inputs.method === "MACRS";
  const isDb = inputs.method === "DDB" || inputs.method === "DB150";

  const result = useMemo(() => calculateDepreciation(inputs), [inputs]);
  const warnings = useMemo(() => validateDepreciation(inputs), [inputs]);

  // Comparison line: GAAP straight-line book basis (vs. MACRS tax, or vs. accelerated).
  const comparison = useMemo(
    () =>
      inputs.method === "SL"
        ? null
        : calculateDepreciation({
            ...inputs,
            method: "SL",
            convention: isMacrs ? "half-year" : inputs.convention,
          }),
    [inputs, isMacrs],
  );

  const chartData = useMemo(() => {
    const years = Math.max(
      result.schedule.length,
      comparison?.schedule.length ?? 0,
    );
    return Array.from({ length: years + 1 }, (_, y) => ({
      year: y,
      selected:
        y === 0
          ? inputs.cost
          : (result.schedule[y - 1]?.endingBookValue ??
            result.schedule.at(-1)?.endingBookValue),
      comparison:
        comparison &&
        (y === 0
          ? inputs.cost
          : (comparison.schedule[y - 1]?.endingBookValue ??
            comparison.schedule.at(-1)?.endingBookValue)),
    }));
  }, [result, comparison, inputs.cost]);

  const series: SeriesSpec[] = [
    {
      key: "selected",
      label: isMacrs
        ? "Tax basis (MACRS)"
        : `Book value — ${DEPRECIATION_METHOD_LABELS[inputs.method]}`,
      color: SERIES.s1,
    },
    ...(comparison
      ? [
          {
            key: "comparison",
            label: isMacrs
              ? "Book value (GAAP straight-line, half-year)"
              : "Book value — Straight-line",
            color: SERIES.s2,
          },
        ]
      : []),
  ];

  const exportCsv = () =>
    downloadCsv(
      `depreciation-${inputs.method.toLowerCase()}`,
      toCsv<DepreciationScheduleRow>(result.schedule, [
        { header: "Year", value: (r) => r.year },
        { header: "Beginning Book Value", value: (r) => r.beginningBookValue },
        { header: "Rate", value: (r) => r.rate },
        { header: "Depreciation", value: (r) => r.depreciation },
        {
          header: "Accumulated Depreciation",
          value: (r) => r.accumulatedDepreciation,
        },
        { header: "Ending Book Value", value: (r) => r.endingBookValue },
        { header: "Note", value: (r) => r.note ?? "" },
      ]),
    );

  const f = firstYearFraction(inputs.convention, inputs.firstYearMonths);
  const steps: FormulaStep[] = (() => {
    const base = inputs.cost - inputs.salvageValue;
    switch (inputs.method) {
      case "SL":
        return [
          {
            label: "Depreciable base",
            formula: "Cost − Salvage",
            result: formatCurrency(base),
          },
          {
            label: "Annual depreciation",
            formula: "(Cost − Salvage) / Useful life",
            substitution: `${formatCurrency(base)} / ${inputs.usefulLife}`,
            result: formatCurrency(base / inputs.usefulLife),
          },
          {
            label: "First-year fraction",
            formula: "convention",
            result: formatNumber(f, 4),
          },
        ];
      case "SYD": {
        const life = Math.max(1, Math.round(inputs.usefulLife));
        const syd = (life * (life + 1)) / 2;
        return [
          {
            label: "Depreciable base",
            formula: "Cost − Salvage",
            result: formatCurrency(base),
          },
          {
            label: "Sum of the years' digits",
            formula: "L(L + 1) / 2",
            substitution: `${life}(${life + 1}) / 2`,
            result: String(syd),
          },
          {
            label: "Year k depreciation",
            formula: "Base × (L − k + 1) / SYD",
            substitution: `Year 1: ${formatCurrency(base)} × ${life}/${syd}`,
            result: formatCurrency((base * life) / syd),
          },
        ];
      }
      case "MACRS":
        return [
          {
            label: "Tax basis",
            formula: "Cost (salvage ignored)",
            result: formatCurrency(inputs.cost),
          },
          {
            label: "Year k deduction",
            formula: "Basis × Table A-1 rate_k",
            substitution: `Year 1: ${formatCurrency(inputs.cost)} × ${formatPercent(result.macrsRates[0], 2)}`,
            result: formatCurrency(result.schedule[0]?.depreciation),
          },
          {
            label: "Recovery years",
            formula: "class life + 1 (half-year)",
            result: String(result.macrsRates.length),
          },
        ];
      default: {
        const factor = inputs.method === "DDB" ? 2 : 1.5;
        return [
          {
            label: "Declining-balance rate",
            formula: `${factor} / Useful life`,
            substitution: `${factor} / ${inputs.usefulLife}`,
            result: formatPercent(factor / inputs.usefulLife, rateDecimals),
          },
          {
            label: "Year k depreciation",
            formula: "Beginning book value × rate (salvage not deducted)",
            substitution: `Year 1: ${formatCurrency(inputs.cost)} × ${formatPercent(factor / inputs.usefulLife, 2)}${f < 1 ? ` × ${formatNumber(f, 4)}` : ""}`,
            result: formatCurrency(result.schedule[0]?.depreciation),
          },
          {
            label: "Salvage floor",
            formula: "Depreciation ≤ Beginning BV − Salvage",
            result: formatCurrency(inputs.salvageValue),
          },
          {
            label: "Straight-line switch",
            formula: inputs.switchToStraightLine
              ? "Switch when (BV − Salvage) / remaining life > DB amount"
              : "Off",
            result: result.switchYear ? `Year ${result.switchYear}` : "—",
          },
        ];
      }
    }
  })();

  return (
    <TabLayout
      title="Depreciation — GAAP & IRS MACRS"
      description="Book (financial reporting) depreciation under GAAP methods, or tax depreciation under IRS MACRS half-year tables."
      toolbar={
        <TabToolbar
          calc={calc}
          onExportCsv={exportCsv}
          exportDisabled={!result.schedule.length}
        />
      }
      inputs={
        <>
          <CurrencyField
            label="Depreciable cost basis"
            value={inputs.cost}
            onChange={(v) => set("cost", v)}
          />
          <CurrencyField
            label="Salvage value"
            value={inputs.salvageValue}
            onChange={(v) => set("salvageValue", v)}
            hint={isMacrs ? "Ignored by MACRS" : "GAAP methods"}
          />
          <SelectField
            label="Method"
            value={inputs.method}
            options={METHOD_OPTIONS}
            onChange={(v) => set("method", v)}
          />
          {isMacrs ? (
            <SelectField
              label="Recovery period (property class)"
              value={inputs.macrsClass}
              options={MACRS_OPTIONS}
              onChange={(v) => set("macrsClass", v)}
            />
          ) : (
            <>
              <NumberField
                label="Useful life"
                value={inputs.usefulLife}
                onChange={(v) => set("usefulLife", v)}
                suffix="yrs"
              />
              <SelectField
                label="First-year convention"
                value={inputs.convention}
                options={CONVENTION_OPTIONS}
                onChange={(v) => set("convention", v)}
              />
              {inputs.convention === "partial" && (
                <NumberField
                  label="Months in service in year 1"
                  value={inputs.firstYearMonths}
                  onChange={(v) => set("firstYearMonths", v)}
                  suffix="mo"
                />
              )}
            </>
          )}
          {isDb && (
            <Toggle
              label="Auto-switch to straight-line when optimal"
              description="Switches once (BV − salvage) ÷ remaining life exceeds the declining-balance amount."
              checked={inputs.switchToStraightLine}
              onChange={(v) => set("switchToStraightLine", v)}
            />
          )}
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            isMacrs
              ? "bg-violet-100 text-violet-800"
              : "bg-sky-100 text-sky-800"
          }`}
        >
          {isMacrs
            ? "TAX BASIS · IRS MACRS (GDS, half-year)"
            : "BOOK BASIS · GAAP financial reporting"}
        </span>
        {isMacrs && (
          <span className="text-xs text-slate-600">
            Pub. 946 Table A-1, {inputs.macrsClass}-year:{" "}
            <span className="font-mono tabular">
              {MACRS_HALF_YEAR_RATES[inputs.macrsClass]
                .map((r) => (r * 100).toFixed(2) + "%")
                .join(" · ")}
            </span>
          </span>
        )}
      </div>
      <KpiGrid>
        <KpiCard
          label={isMacrs ? "Tax basis" : "Depreciable base"}
          value={formatCurrency(result.depreciableBase)}
        />
        <KpiCard
          label="Year 1 depreciation"
          value={formatCurrency(result.schedule[0]?.depreciation)}
          emphasis
        />
        <KpiCard
          label="Total depreciation"
          value={formatCurrency(result.totalDepreciation)}
          sublabel={`${result.schedule.length} years`}
        />
        <KpiCard
          label={isMacrs ? "Year 1 book (SL) vs tax" : "Ending book value"}
          value={
            isMacrs
              ? formatCurrency(
                  (comparison?.schedule[0]?.depreciation ?? 0) -
                    (result.schedule[0]?.depreciation ?? 0),
                )
              : formatCurrency(result.schedule.at(-1)?.endingBookValue)
          }
          sublabel={
            isMacrs
              ? "Book − tax deduction (temporary difference)"
              : `Salvage ${formatCurrency(inputs.salvageValue)}`
          }
        />
      </KpiGrid>
      <FormulaCard steps={steps} />
      <Card
        title={isMacrs ? "Tax basis vs. GAAP book value" : "Book value by year"}
      >
        <TimeSeriesChart
          data={chartData}
          xKey="year"
          xLabel="Year"
          series={series}
          referenceY={isMacrs ? 0 : inputs.salvageValue}
          ariaLabel="Book value by year"
        />
      </Card>
      <Card title="Depreciation schedule">
        <DataTable
          rows={result.schedule}
          rowKey={(r) => r.year}
          columns={[
            { key: "y", header: "Year", cell: (r) => r.year },
            {
              key: "b",
              header: "Beginning book value",
              cell: (r) => formatCurrency(r.beginningBookValue),
            },
            {
              key: "r",
              header: isMacrs ? "MACRS rate" : "Rate",
              cell: (r) => formatPercent(r.rate, isMacrs ? 2 : rateDecimals),
            },
            {
              key: "d",
              header: "Depreciation",
              cell: (r) => formatCurrency(r.depreciation),
            },
            {
              key: "a",
              header: "Accumulated",
              cell: (r) => formatCurrency(r.accumulatedDepreciation),
            },
            {
              key: "e",
              header: "Ending book value",
              cell: (r) => formatCurrency(r.endingBookValue),
            },
            {
              key: "n",
              header: "Note",
              align: "left",
              cell: (r) => (
                <span className="text-xs text-slate-500">{r.note ?? ""}</span>
              ),
            },
          ]}
          caption="Depreciation schedule"
        />
      </Card>
    </TabLayout>
  );
}
