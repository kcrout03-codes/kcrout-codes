"use client";

import { Info } from "lucide-react";
import { useMemo, useState } from "react";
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
import { DataTable, type Column } from "@/components/shared/DataTable";
import { TabLayout } from "@/components/shared/TabLayout";
import { TabToolbar } from "@/components/shared/TabToolbar";
import { ValidationWarnings } from "@/components/shared/ValidationWarnings";
import { BondComparisonChart } from "@/components/charts/BondComparisonChart";
import { useSettings } from "@/components/providers/SettingsProvider";
import { useCalculator } from "@/hooks/useCalculator";
import type {
  BondComparisonRow,
  BondScheduleRow,
  BondViewMode,
  CouponFrequency,
} from "@/types/accounting";
import { calculateBond, validateBond } from "@/utils/bond";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

const FREQUENCIES = [
  { value: 1, label: "Annual (p = 1)" },
  { value: 2, label: "Semi-annual (p = 2)" },
  { value: 4, label: "Quarterly (p = 4)" },
] as const satisfies readonly { value: CouponFrequency; label: string }[];

const scheduleColumns: Column<BondScheduleRow>[] = [
  { key: "p", header: "Period", cell: (r) => r.period },
  {
    key: "b",
    header: "Beginning CV",
    cell: (r) => formatCurrency(r.beginningCarryingValue),
  },
  { key: "c", header: "Cash paid", cell: (r) => formatCurrency(r.cashPaid) },
  {
    key: "i",
    header: "Interest expense",
    cell: (r) => formatCurrency(r.interestExpense),
  },
  {
    key: "a",
    header: "Amortization",
    cell: (r) => formatCurrency(r.amortization),
  },
  {
    key: "u",
    header: "Unamortized disc./(prem.)",
    cell: (r) => formatCurrency(r.unamortizedBalance),
  },
  {
    key: "e",
    header: "Ending CV",
    cell: (r) => formatCurrency(r.endingCarryingValue),
  },
];

const comparisonColumns: Column<BondComparisonRow>[] = [
  { key: "p", header: "Period", cell: (r) => r.period },
  {
    key: "eiCv",
    header: "EI carrying value",
    cell: (r) => formatCurrency(r.effectiveCarryingValue),
  },
  {
    key: "slCv",
    header: "SL carrying value",
    cell: (r) => formatCurrency(r.straightLineCarryingValue),
  },
  {
    key: "sp",
    header: "CV spread (EI − SL)",
    cell: (r) => formatCurrency(r.carryingValueSpread),
  },
  {
    key: "eiI",
    header: "EI interest",
    cell: (r) => formatCurrency(r.effectiveInterest),
  },
  {
    key: "slI",
    header: "SL interest",
    cell: (r) => formatCurrency(r.straightLineInterest),
  },
  {
    key: "d",
    header: "Interest diff. (EI − SL)",
    cell: (r) => formatCurrency(r.interestDifference),
  },
];

function scheduleCsv(rows: BondScheduleRow[]) {
  return toCsv(rows, [
    { header: "Period", value: (r) => r.period },
    {
      header: "Beginning Carrying Value",
      value: (r) => r.beginningCarryingValue,
    },
    { header: "Cash Paid", value: (r) => r.cashPaid },
    { header: "Interest Expense", value: (r) => r.interestExpense },
    { header: "Amortization", value: (r) => r.amortization },
    {
      header: "Unamortized Discount (Premium)",
      value: (r) => r.unamortizedBalance,
    },
    { header: "Ending Carrying Value", value: (r) => r.endingCarryingValue },
  ]);
}

export function BondAmortizationTab() {
  const calc = useCalculator("bond");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const [view, setView] = useState<BondViewMode>("compare");
  const result = useMemo(() => calculateBond(inputs), [inputs]);
  const warnings = useMemo(() => validateBond(inputs), [inputs]);
  const { pricing, totals } = result;
  const isDiscount = pricing.classification === "Discount";
  const amortLabel = isDiscount
    ? "discount"
    : pricing.classification === "Premium"
      ? "premium"
      : "discount/premium";

  const exportCsv = () => {
    if (view === "effective")
      return downloadCsv(
        "bond-effective-interest",
        scheduleCsv(result.effective),
      );
    if (view === "straight-line")
      return downloadCsv(
        "bond-straight-line",
        scheduleCsv(result.straightLine),
      );
    downloadCsv(
      "bond-comparison",
      toCsv(result.comparison, [
        { header: "Period", value: (r) => r.period },
        {
          header: "Effective Interest Carrying Value",
          value: (r) => r.effectiveCarryingValue,
        },
        {
          header: "Straight-Line Carrying Value",
          value: (r) => r.straightLineCarryingValue,
        },
        {
          header: "Carrying Value Spread (EI - SL)",
          value: (r) => r.carryingValueSpread,
        },
        {
          header: "Effective Interest Expense",
          value: (r) => r.effectiveInterest,
        },
        {
          header: "Straight-Line Interest Expense",
          value: (r) => r.straightLineInterest,
        },
        {
          header: "Interest Difference (EI - SL)",
          value: (r) => r.interestDifference,
        },
        { header: "Face Value", value: (r) => r.faceValue },
      ]),
    );
  };

  const r = pricing.effectiveRatePerPeriod;

  return (
    <TabLayout
      title="Bond Pricing & Amortization"
      description="Price a bond from the market yield, then amortize the discount or premium using the effective interest and straight-line methods."
      toolbar={
        <TabToolbar
          calc={calc}
          onExportCsv={exportCsv}
          exportDisabled={!result.effective.length}
        />
      }
      inputs={
        <>
          <CurrencyField
            label="Face / par value (F)"
            value={inputs.faceValue}
            onChange={(v) => set("faceValue", v)}
          />
          <PercentField
            label="Stated annual coupon rate (c)"
            value={inputs.couponRate}
            onChange={(v) => set("couponRate", v)}
          />
          <PercentField
            label="Market yield, annual (y)"
            value={inputs.marketYield}
            onChange={(v) => set("marketYield", v)}
          />
          <NumberField
            label="Term (T)"
            value={inputs.years}
            onChange={(v) => set("years", v)}
            suffix="yrs"
          />
          <SelectField
            label="Coupon frequency (p)"
            value={inputs.frequency}
            options={FREQUENCIES}
            onChange={(v) => set("frequency", v)}
          />
          <CurrencyField
            label="Issue price override (optional)"
            value={inputs.issuePriceOverride ?? NaN}
            onChange={(v) =>
              set("issuePriceOverride", Number.isFinite(v) ? v : null)
            }
            placeholder="Use computed price"
            hint="Solves implied yield"
          />
          <SegmentedControl
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "effective", label: "Effective" },
              { value: "straight-line", label: "Straight-line" },
              { value: "compare", label: "Compare" },
            ]}
          />
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <KpiGrid>
        <KpiCard
          label="Issue price"
          value={formatCurrency(pricing.issuePrice)}
          emphasis
          sublabel={
            pricing.usedOverride
              ? `Override · computed ${formatCurrency(pricing.computedPrice)}`
              : "Computed from market yield"
          }
        />
        <KpiCard
          label={`Classification: ${pricing.classification}`}
          value={formatCurrency(Math.abs(pricing.premiumOrDiscount))}
          sublabel={`Total ${amortLabel} to amortize`}
        />
        <KpiCard
          label="Total interest expense"
          value={formatCurrency(
            view === "straight-line"
              ? totals.straightLineInterest
              : totals.effectiveInterest,
          )}
          sublabel={`Cash paid ${formatCurrency(totals.cashPaid)} · same under both methods`}
        />
        <KpiCard
          label="Peak CV spread (EI − SL)"
          value={formatCurrency(totals.peakCarryingValueSpread)}
          sublabel={`At period ${totals.peakSpreadPeriod}`}
        />
      </KpiGrid>
      <FormulaCard
        steps={[
          {
            label: "Coupon payment",
            formula: "PMT = F × (c / p)",
            substitution: `${formatCurrency(inputs.faceValue)} × ${formatPercent(inputs.couponRate, rateDecimals)} / ${inputs.frequency}`,
            result: formatCurrency(pricing.couponPayment),
          },
          {
            label: "Periodic yield & periods",
            formula: "r_eff = y / p;  N = T × p",
            substitution: `${formatPercent(inputs.marketYield, rateDecimals)} / ${inputs.frequency};  ${inputs.years} × ${inputs.frequency}`,
            result: `${formatPercent(pricing.ratePerPeriod, rateDecimals)} · N = ${pricing.periods}`,
          },
          {
            label: "Price",
            formula: "PMT × [1 − (1 + r)^−N] / r + F × (1 + r)^−N",
            result: formatCurrency(pricing.computedPrice),
          },
          ...(pricing.usedOverride
            ? [
                {
                  label: "Implied effective yield",
                  formula: "Solve Price_override = PV(cash flows) for r",
                  result: `${formatPercent(r, rateDecimals)} / period (${formatPercent(pricing.effectiveAnnualYield, rateDecimals)} annual)`,
                },
              ]
            : []),
          {
            label: "Effective interest",
            formula: "Interest = Beg. CV × r_eff;  Amort. = |Interest − PMT|",
            substitution: `Period 1: ${formatCurrency(pricing.issuePrice)} × ${formatPercent(r, rateDecimals)}`,
            result: formatCurrency(result.effective[0]?.interestExpense),
          },
          {
            label: "Straight-line",
            formula: `Amort. = Total ${amortLabel} / N;  Interest = PMT ${isDiscount ? "+" : "−"} Amort.`,
            substitution: `${formatCurrency(Math.abs(pricing.premiumOrDiscount))} / ${pricing.periods}`,
            result: formatCurrency(
              Math.abs(result.straightLine[0]?.amortization ?? NaN),
            ),
          },
        ]}
        footnote={
          <span className="flex gap-1.5">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Straight-line amortization is permitted under US GAAP (ASC 835-30)
            only when the results are not materially different from the
            effective interest method. Both schedules clamp the final carrying
            value to face value ({formatCurrency(inputs.faceValue)}).
          </span>
        }
      />
      <Card title="Effective interest vs. straight-line">
        <BondComparisonChart
          rows={result.comparison}
          faceValue={inputs.faceValue}
          viewMode={view}
        />
        <p className="mt-2 text-xs text-slate-500">
          Periodic yield {formatNumber(r * 100, rateDecimals)}% ·{" "}
          {pricing.periods} periods
        </p>
      </Card>
      {view === "compare" ? (
        <Card title="Period-by-period comparison">
          <DataTable
            rows={result.comparison}
            rowKey={(row) => row.period}
            columns={comparisonColumns}
            caption="Bond comparison"
          />
        </Card>
      ) : (
        <Card
          title={
            view === "effective"
              ? "Effective interest schedule"
              : "Straight-line schedule"
          }
        >
          <DataTable
            rows={view === "effective" ? result.effective : result.straightLine}
            rowKey={(row) => row.period}
            columns={scheduleColumns}
            caption="Bond amortization schedule"
          />
        </Card>
      )}
    </TabLayout>
  );
}
