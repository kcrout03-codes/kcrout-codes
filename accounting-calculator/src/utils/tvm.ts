import type {
  AnnuityInputs,
  AnnuityResult,
  AnnuityScheduleRow,
  AnnuityType,
  LumpSumInputs,
  LumpSumResult,
  ValuePoint,
} from "@/types/accounting";

/** Max points emitted for chart timelines (daily compounding can be huge). */
const MAX_TIMELINE_POINTS = 400;

// ---------------------------------------------------------------------------
// Lump sum
// ---------------------------------------------------------------------------

/** (1 + i)^n — no intermediate rounding. */
export function growthFactor(ratePerPeriod: number, periods: number): number {
  return Math.pow(1 + ratePerPeriod, periods);
}

/** FV = PV * (1 + r/m)^(n*m) */
export function futureValueLumpSum(
  presentValue: number,
  annualRate: number,
  years: number,
  compoundingPerYear = 1,
): number {
  return (
    presentValue *
    growthFactor(annualRate / compoundingPerYear, years * compoundingPerYear)
  );
}

/** PV = FV / (1 + r/m)^(n*m) */
export function presentValueLumpSum(
  futureValue: number,
  annualRate: number,
  years: number,
  compoundingPerYear = 1,
): number {
  return (
    futureValue /
    growthFactor(annualRate / compoundingPerYear, years * compoundingPerYear)
  );
}

export function totalPeriodsFor(inputs: LumpSumInputs): number {
  return inputs.periodMode === "years"
    ? inputs.years * inputs.compounding
    : inputs.totalPeriods;
}

export function calculateLumpSum(inputs: LumpSumInputs): LumpSumResult {
  const ratePerPeriod = inputs.annualRate / inputs.compounding;
  const totalPeriods = totalPeriodsFor(inputs);
  const factor = growthFactor(ratePerPeriod, totalPeriods);

  const presentValue =
    inputs.solveFor === "fv" ? inputs.amount : inputs.amount / factor;
  const futureValue =
    inputs.solveFor === "fv" ? inputs.amount * factor : inputs.amount;

  const timeline: ValuePoint[] = [];
  if (Number.isFinite(totalPeriods) && totalPeriods > 0) {
    const steps = Math.min(Math.ceil(totalPeriods), MAX_TIMELINE_POINTS);
    for (let s = 0; s <= steps; s++) {
      const period = (totalPeriods * s) / steps;
      timeline.push({
        period,
        value: presentValue * growthFactor(ratePerPeriod, period),
      });
    }
  }

  return {
    presentValue,
    futureValue,
    ratePerPeriod,
    totalPeriods,
    growthFactor: factor,
    discountFactor: 1 / factor,
    totalInterest: futureValue - presentValue,
    timeline,
  };
}

export function validateLumpSum(inputs: LumpSumInputs): string[] {
  const warnings: string[] = [];
  const periods = totalPeriodsFor(inputs);
  if (!Number.isFinite(inputs.amount)) warnings.push("Enter an amount.");
  if (!Number.isFinite(inputs.annualRate))
    warnings.push("Enter an annual rate.");
  if (!Number.isFinite(periods))
    warnings.push("Enter the number of years or periods.");
  if (periods < 0)
    warnings.push(
      "Number of periods is negative — results discount/compound in reverse.",
    );
  if (inputs.annualRate > 1)
    warnings.push(
      "Annual rate exceeds 100% — still computed, double-check the input.",
    );
  if (inputs.annualRate / inputs.compounding <= -1)
    warnings.push("Rate per period must be greater than -100%.");
  return warnings;
}

// ---------------------------------------------------------------------------
// Annuities
// ---------------------------------------------------------------------------

/** Ordinary-annuity PV factor (1 - (1+i)^-n) / i, or n when i = 0. */
export function pvAnnuityFactor(
  ratePerPeriod: number,
  periods: number,
): number {
  if (ratePerPeriod === 0) return periods;
  return (1 - Math.pow(1 + ratePerPeriod, -periods)) / ratePerPeriod;
}

/** Ordinary-annuity FV factor ((1+i)^n - 1) / i, or n when i = 0. */
export function fvAnnuityFactor(
  ratePerPeriod: number,
  periods: number,
): number {
  if (ratePerPeriod === 0) return periods;
  return (Math.pow(1 + ratePerPeriod, periods) - 1) / ratePerPeriod;
}

function timing(type: AnnuityType, ratePerPeriod: number): number {
  return type === "due" ? 1 + ratePerPeriod : 1;
}

export function presentValueAnnuity(
  payment: number,
  ratePerPeriod: number,
  periods: number,
  type: AnnuityType = "ordinary",
): number {
  return (
    payment *
    pvAnnuityFactor(ratePerPeriod, periods) *
    timing(type, ratePerPeriod)
  );
}

export function futureValueAnnuity(
  payment: number,
  ratePerPeriod: number,
  periods: number,
  type: AnnuityType = "ordinary",
): number {
  return (
    payment *
    fvAnnuityFactor(ratePerPeriod, periods) *
    timing(type, ratePerPeriod)
  );
}

/**
 * Accumulation schedule. Ordinary annuity: interest on the beginning balance,
 * then the payment lands at period end. Annuity due: the payment lands at the
 * start of the period and earns interest for that period.
 */
export function annuityAccumulationSchedule(
  inputs: AnnuityInputs,
): AnnuityScheduleRow[] {
  const { payment, ratePerPeriod, periods, type } = inputs;
  const rows: AnnuityScheduleRow[] = [];
  if (!Number.isFinite(periods) || periods <= 0) return rows;
  const n = Math.min(Math.floor(periods), 1200);
  let balance = 0;
  for (let period = 1; period <= n; period++) {
    const beginningBalance = balance;
    const interestBase =
      type === "due" ? beginningBalance + payment : beginningBalance;
    const interest = interestBase * ratePerPeriod;
    balance = beginningBalance + payment + interest;
    rows.push({
      period,
      beginningBalance,
      payment,
      interest,
      endingBalance: balance,
    });
  }
  return rows;
}

export function calculateAnnuity(inputs: AnnuityInputs): AnnuityResult {
  const { payment, ratePerPeriod, periods, type } = inputs;
  const pvFactor = pvAnnuityFactor(ratePerPeriod, periods);
  const fvFactor = fvAnnuityFactor(ratePerPeriod, periods);
  const timingMultiplier = timing(type, ratePerPeriod);
  const futureValue = payment * fvFactor * timingMultiplier;
  const totalPayments = payment * periods;
  return {
    type,
    presentValue: payment * pvFactor * timingMultiplier,
    futureValue,
    pvFactor,
    fvFactor,
    timingMultiplier,
    totalPayments,
    totalInterest: futureValue - totalPayments,
    schedule: annuityAccumulationSchedule(inputs),
  };
}

export function validateAnnuity(inputs: AnnuityInputs): string[] {
  const warnings: string[] = [];
  if (!Number.isFinite(inputs.payment))
    warnings.push("Enter a payment amount.");
  if (!Number.isFinite(inputs.ratePerPeriod))
    warnings.push("Enter a rate per period.");
  if (!Number.isFinite(inputs.periods))
    warnings.push("Enter the number of periods.");
  if (inputs.periods < 0) warnings.push("Number of periods is negative.");
  if (Number.isFinite(inputs.periods) && !Number.isInteger(inputs.periods))
    warnings.push(
      "Fractional periods: factors are computed, but the schedule shows whole periods only.",
    );
  if (inputs.ratePerPeriod > 1)
    warnings.push("Rate per period exceeds 100% — still computed.");
  if (inputs.ratePerPeriod <= -1)
    warnings.push("Rate per period must be greater than -100%.");
  return warnings;
}
