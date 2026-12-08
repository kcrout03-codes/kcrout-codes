import type {
  LoanInputs,
  LoanResult,
  LoanScheduleRow,
} from "@/types/accounting";

/** Guard against runaway schedules (e.g. weekly payments for 100 years). */
export const MAX_LOAN_PERIODS = 5200;

/**
 * Level periodic payment: P * i / (1 - (1 + i)^-n), or P / n when i = 0.
 */
export function periodicPayment(
  principal: number,
  ratePerPeriod: number,
  numberOfPayments: number,
): number {
  if (numberOfPayments <= 0) return NaN;
  if (ratePerPeriod === 0) return principal / numberOfPayments;
  return (
    (principal * ratePerPeriod) /
    (1 - Math.pow(1 + ratePerPeriod, -numberOfPayments))
  );
}

export function numberOfPaymentsFor(inputs: LoanInputs): number {
  const years = inputs.termUnit === "years" ? inputs.term : inputs.term / 12;
  return Math.round(years * inputs.paymentsPerYear);
}

/**
 * Builds the amortization schedule. Interest = beginning balance * i;
 * principal = payment - interest. The final row retires the exact remaining
 * balance so the schedule always ends at 0.00 despite floating-point drift.
 */
export function amortizationSchedule(
  principal: number,
  ratePerPeriod: number,
  numberOfPayments: number,
): LoanScheduleRow[] {
  const rows: LoanScheduleRow[] = [];
  const n = Math.min(numberOfPayments, MAX_LOAN_PERIODS);
  if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(principal)) return rows;

  const payment = periodicPayment(principal, ratePerPeriod, n);
  let balance = principal;
  let cumulativeInterest = 0;

  for (let period = 1; period <= n; period++) {
    const beginningBalance = balance;
    const interest = beginningBalance * ratePerPeriod;
    const isLast = period === n;
    const principalPart = isLast ? beginningBalance : payment - interest;
    const actualPayment = isLast ? beginningBalance + interest : payment;
    balance = isLast ? 0 : beginningBalance - principalPart;
    cumulativeInterest += interest;
    rows.push({
      period,
      beginningBalance,
      payment: actualPayment,
      interest,
      principal: principalPart,
      endingBalance: balance,
      cumulativeInterest,
    });
  }
  return rows;
}

export function calculateLoan(inputs: LoanInputs): LoanResult {
  const ratePerPeriod = inputs.annualRate / inputs.paymentsPerYear;
  const numberOfPayments = numberOfPaymentsFor(inputs);
  const schedule = amortizationSchedule(
    inputs.principal,
    ratePerPeriod,
    numberOfPayments,
  );
  const totalPaid = schedule.reduce((sum, row) => sum + row.payment, 0);
  const totalInterest = schedule.reduce((sum, row) => sum + row.interest, 0);
  return {
    periodicPayment: periodicPayment(
      inputs.principal,
      ratePerPeriod,
      numberOfPayments,
    ),
    ratePerPeriod,
    numberOfPayments,
    totalPaid,
    totalInterest,
    schedule,
  };
}

export function validateLoan(inputs: LoanInputs): string[] {
  const warnings: string[] = [];
  const n = numberOfPaymentsFor(inputs);
  if (!Number.isFinite(inputs.principal))
    warnings.push("Enter a principal amount.");
  if (!Number.isFinite(inputs.annualRate))
    warnings.push("Enter an annual rate.");
  if (!Number.isFinite(inputs.term)) warnings.push("Enter a loan term.");
  if (inputs.principal < 0) warnings.push("Principal is negative.");
  if (inputs.term < 0)
    warnings.push("Loan term is negative — no schedule can be built.");
  else if (Number.isFinite(n) && n === 0 && inputs.term > 0)
    warnings.push("Term is shorter than one payment period.");
  if (inputs.annualRate > 1)
    warnings.push("Annual rate exceeds 100% — still computed.");
  if (inputs.annualRate < 0) warnings.push("Negative interest rate.");
  if (n > MAX_LOAN_PERIODS)
    warnings.push(
      `Schedule truncated to ${MAX_LOAN_PERIODS.toLocaleString()} payments.`,
    );
  return warnings;
}
