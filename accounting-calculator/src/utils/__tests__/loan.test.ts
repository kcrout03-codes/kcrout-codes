import { describe, expect, it } from "vitest";
import {
  amortizationSchedule,
  calculateLoan,
  numberOfPaymentsFor,
  periodicPayment,
  validateLoan,
} from "@/utils/loan";
import type { LoanInputs } from "@/types/accounting";

const mortgage: LoanInputs = {
  principal: 200_000,
  annualRate: 0.06,
  term: 30,
  termUnit: "years",
  paymentsPerYear: 12,
};

describe("periodic payment", () => {
  it("computes a 30-year fixed mortgage payment", () => {
    expect(periodicPayment(200_000, 0.005, 360)).toBeCloseTo(1199.10105, 5);
  });

  it("computes an annual installment loan payment", () => {
    // 10,000 at 8% for 5 years
    expect(periodicPayment(10_000, 0.08, 5)).toBeCloseTo(2504.564546, 5);
  });

  it("divides evenly when the rate is zero", () => {
    expect(periodicPayment(12_000, 0, 24)).toBe(500);
  });

  it("converts term in months to number of payments", () => {
    expect(
      numberOfPaymentsFor({ ...mortgage, term: 60, termUnit: "months" }),
    ).toBe(60);
    expect(
      numberOfPaymentsFor({ ...mortgage, term: 2, paymentsPerYear: 26 }),
    ).toBe(52);
  });
});

describe("loan amortization schedule", () => {
  const result = calculateLoan(mortgage);

  it("has one row per payment", () => {
    expect(result.numberOfPayments).toBe(360);
    expect(result.schedule).toHaveLength(360);
  });

  it("computes total interest paid", () => {
    expect(result.totalInterest).toBeCloseTo(231_676.38, 1);
    expect(result.totalPaid).toBeCloseTo(result.totalInterest + 200_000, 6);
  });

  it("splits the first payment into interest and principal", () => {
    const first = result.schedule[0];
    expect(first.beginningBalance).toBe(200_000);
    expect(first.interest).toBeCloseTo(1000, 10);
    expect(first.principal).toBeCloseTo(199.10105, 5);
    expect(first.endingBalance).toBeCloseTo(199_800.89895, 5);
  });

  it("keeps every row internally consistent", () => {
    for (const row of result.schedule) {
      expect(row.interest).toBeCloseTo(row.beginningBalance * 0.005, 8);
      expect(row.interest + row.principal).toBeCloseTo(row.payment, 8);
      expect(row.beginningBalance - row.principal).toBeCloseTo(
        row.endingBalance,
        6,
      );
    }
    for (let i = 1; i < result.schedule.length; i++) {
      expect(result.schedule[i].beginningBalance).toBe(
        result.schedule[i - 1].endingBalance,
      );
    }
  });

  it("ends with a balance of exactly 0.00", () => {
    const last = result.schedule.at(-1)!;
    expect(last.endingBalance).toBe(0);
    expect(last.payment).toBeCloseTo(1199.10105, 5);
  });

  it("matches a small annual schedule row by row", () => {
    const rows = amortizationSchedule(10_000, 0.08, 5);
    const expectedInterest = [800, 663.634836, 516.36046, 357.304133, 185.5233];
    rows.forEach((row, i) =>
      expect(row.interest).toBeCloseTo(expectedInterest[i], 5),
    );
    expect(rows.at(-1)!.endingBalance).toBe(0);
    expect(rows.reduce((s, r) => s + r.principal, 0)).toBeCloseTo(10_000, 8);
  });

  it("handles a zero-rate loan", () => {
    const r = calculateLoan({
      ...mortgage,
      annualRate: 0,
      term: 12,
      termUnit: "months",
    });
    expect(r.periodicPayment).toBeCloseTo(200_000 / 12, 10);
    expect(r.totalInterest).toBe(0);
    expect(r.schedule.at(-1)!.endingBalance).toBe(0);
  });

  it("returns an empty schedule (and a warning) for a negative term", () => {
    const bad = { ...mortgage, term: -5 };
    expect(calculateLoan(bad).schedule).toHaveLength(0);
    expect(validateLoan(bad).length).toBeGreaterThan(0);
  });
});
