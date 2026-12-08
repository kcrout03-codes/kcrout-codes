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
import type { LoanScheduleRow, PaymentFrequency } from "@/types/accounting";
import { calculateLoan, validateLoan } from "@/utils/loan";
import {
  downloadCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

const FREQUENCIES = [
  { value: 12, label: "Monthly (12/yr)" },
  { value: 26, label: "Bi-weekly (26/yr)" },
  { value: 52, label: "Weekly (52/yr)" },
  { value: 4, label: "Quarterly (4/yr)" },
  { value: 2, label: "Semi-annual (2/yr)" },
  { value: 1, label: "Annual (1/yr)" },
] as const satisfies readonly { value: PaymentFrequency; label: string }[];

export function LoanAmortizationTab() {
  const calc = useCalculator("loan");
  const { inputs, set } = calc;
  const { rateDecimals } = useSettings();
  const result = useMemo(() => calculateLoan(inputs), [inputs]);
  const warnings = useMemo(() => validateLoan(inputs), [inputs]);
  const last = result.schedule.at(-1);

  const chartData = useMemo(
    () => [
      { period: 0, balance: inputs.principal, interest: 0 },
      ...result.schedule.map((r) => ({
        period: r.period,
        balance: r.endingBalance,
        interest: r.cumulativeInterest,
      })),
    ],
    [result.schedule, inputs.principal],
  );

  const exportCsv = () =>
    downloadCsv(
      "loan-amortization-schedule",
      toCsv<LoanScheduleRow>(result.schedule, [
        { header: "Period", value: (r) => r.period },
        { header: "Beginning Balance", value: (r) => r.beginningBalance },
        { header: "Payment", value: (r) => r.payment },
        { header: "Interest Expense", value: (r) => r.interest },
        { header: "Principal Reduction", value: (r) => r.principal },
        { header: "Ending Balance", value: (r) => r.endingBalance },
      ]),
    );

  return (
    <TabLayout
      title="Loan Amortization"
      description="Level-payment installment loan. Each payment covers interest on the beginning balance; the rest reduces principal."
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
            label="Principal"
            value={inputs.principal}
            onChange={(v) => set("principal", v)}
          />
          <PercentField
            label="Annual interest rate"
            value={inputs.annualRate}
            onChange={(v) => set("annualRate", v)}
          />
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <NumberField
              label="Term"
              value={inputs.term}
              onChange={(v) => set("term", v)}
            />
            <SegmentedControl
              label="Unit"
              value={inputs.termUnit}
              onChange={(v) => set("termUnit", v)}
              options={[
                { value: "years", label: "Years" },
                { value: "months", label: "Months" },
              ]}
            />
          </div>
          <SelectField
            label="Payment frequency"
            value={inputs.paymentsPerYear}
            options={FREQUENCIES}
            onChange={(v) => set("paymentsPerYear", v)}
          />
        </>
      }
    >
      <ValidationWarnings warnings={warnings} />
      <KpiGrid>
        <KpiCard
          label="Periodic payment"
          value={formatCurrency(result.periodicPayment)}
          emphasis
          sublabel={`${result.numberOfPayments} payments`}
        />
        <KpiCard
          label="Total interest"
          value={formatCurrency(result.totalInterest)}
        />
        <KpiCard label="Total paid" value={formatCurrency(result.totalPaid)} />
        <KpiCard
          label="Final balance"
          value={formatCurrency(last?.endingBalance ?? NaN)}
          sublabel="Schedule closes to zero"
        />
      </KpiGrid>
      <FormulaCard
        steps={[
          {
            label: "Rate per period",
            formula: "i = annual rate / payments per year",
            substitution: `${formatPercent(inputs.annualRate, rateDecimals)} / ${inputs.paymentsPerYear}`,
            result: formatPercent(result.ratePerPeriod, rateDecimals),
          },
          {
            label: "Number of payments",
            formula: "n = years × payments per year",
            result: String(result.numberOfPayments),
          },
          {
            label: "Periodic payment",
            formula: "PMT = P × i / [1 − (1 + i)^−n]",
            substitution: `${formatCurrency(inputs.principal)} × ${formatNumber(result.ratePerPeriod, rateDecimals + 2)} / [1 − (1 + i)^−${result.numberOfPayments}]`,
            result: formatCurrency(result.periodicPayment),
          },
          {
            label: "Each period",
            formula: "Interest = Beg. balance × i; Principal = PMT − Interest",
          },
          {
            label: "Total interest",
            formula: "Σ interest = PMT × n − P",
            result: formatCurrency(result.totalInterest),
          },
        ]}
        footnote="The final payment retires the exact remaining balance, so the schedule ends at $0.00 with no rounding drift."
      />
      <Card title="Balance and cumulative interest">
        <TimeSeriesChart
          data={chartData}
          xKey="period"
          xLabel="Payment"
          series={[
            { key: "balance", label: "Remaining balance", color: SERIES.s1 },
            {
              key: "interest",
              label: "Cumulative interest paid",
              color: SERIES.s2,
            },
          ]}
          ariaLabel="Loan balance and cumulative interest by payment"
        />
      </Card>
      <Card title="Amortization schedule">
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
              header: "Interest expense",
              cell: (r) => formatCurrency(r.interest),
            },
            {
              key: "pr",
              header: "Principal reduction",
              cell: (r) => formatCurrency(r.principal),
            },
            {
              key: "e",
              header: "Ending balance",
              cell: (r) => formatCurrency(r.endingBalance),
            },
          ]}
          footer={
            result.schedule.length > 0 && (
              <tr>
                <td className="px-3 py-2 text-left text-xs">Totals</td>
                <td />
                <td className="px-3 py-2 text-right">
                  {formatCurrency(result.totalPaid)}
                </td>
                <td className="px-3 py-2 text-right">
                  {formatCurrency(result.totalInterest)}
                </td>
                <td className="px-3 py-2 text-right">
                  {formatCurrency(result.totalPaid - result.totalInterest)}
                </td>
                <td />
              </tr>
            )
          }
          caption="Loan amortization schedule"
        />
      </Card>
    </TabLayout>
  );
}
