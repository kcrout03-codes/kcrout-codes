import type {
  BondClassification,
  BondComparisonRow,
  BondInputs,
  BondPricing,
  BondResult,
  BondScheduleRow,
} from "@/types/accounting";
import { irr } from "./npvIrr";

/** Cap periods so a typo (e.g. 1000 years quarterly) can't freeze the UI. */
export const MAX_BOND_PERIODS = 1200;

/**
 * Price = PMT * [(1 - (1 + r)^-N) / r] + F * (1 + r)^-N, or PMT * N + F when r = 0.
 */
export function bondPrice(
  faceValue: number,
  couponPayment: number,
  ratePerPeriod: number,
  periods: number,
): number {
  if (ratePerPeriod === 0) return couponPayment * periods + faceValue;
  const discount = Math.pow(1 + ratePerPeriod, -periods);
  return (
    couponPayment * ((1 - discount) / ratePerPeriod) + faceValue * discount
  );
}

export function classifyBond(
  price: number,
  faceValue: number,
): BondClassification {
  const tolerance = Math.max(Math.abs(faceValue) * 1e-9, 1e-9);
  if (price < faceValue - tolerance) return "Discount";
  if (price > faceValue + tolerance) return "Premium";
  return "Par";
}

/** Effective periodic yield implied by a price (the bond's IRR). */
export function yieldFromPrice(
  price: number,
  faceValue: number,
  couponPayment: number,
  periods: number,
): number | null {
  if (periods <= 0) return null;
  const flows = [
    -price,
    ...Array.from({ length: periods }, () => couponPayment),
  ];
  flows[periods] += faceValue;
  const result = irr(flows);
  return result.irr;
}

export function priceBond(inputs: BondInputs): BondPricing {
  const { faceValue, couponRate, marketYield, years, frequency } = inputs;
  const couponPayment = faceValue * (couponRate / frequency);
  const ratePerPeriod = marketYield / frequency;
  const periods = Math.min(Math.round(years * frequency), MAX_BOND_PERIODS);
  const computedPrice = bondPrice(
    faceValue,
    couponPayment,
    ratePerPeriod,
    periods,
  );

  const override = inputs.issuePriceOverride;
  const usedOverride =
    override !== null && Number.isFinite(override) && override > 0;
  const issuePrice = usedOverride ? (override as number) : computedPrice;

  let effectiveRatePerPeriod = ratePerPeriod;
  if (usedOverride) {
    const implied = yieldFromPrice(
      issuePrice,
      faceValue,
      couponPayment,
      periods,
    );
    effectiveRatePerPeriod = implied ?? NaN;
  }

  return {
    couponPayment,
    ratePerPeriod,
    periods,
    computedPrice,
    issuePrice,
    effectiveRatePerPeriod,
    effectiveAnnualYield: effectiveRatePerPeriod * frequency,
    classification: classifyBond(issuePrice, faceValue),
    premiumOrDiscount: issuePrice - faceValue,
    usedOverride,
  };
}

/**
 * Effective interest method: interest expense = beginning carrying value × r.
 * Amortization = |interest expense − cash paid| (added for a discount,
 * subtracted for a premium). The final period is clamped to face value.
 */
export function effectiveInterestSchedule(
  faceValue: number,
  issuePrice: number,
  couponPayment: number,
  ratePerPeriod: number,
  periods: number,
): BondScheduleRow[] {
  const rows: BondScheduleRow[] = [];
  let carrying = issuePrice;
  for (let period = 1; period <= periods; period++) {
    const beginning = carrying;
    let interestExpense = beginning * ratePerPeriod;
    let amortization = interestExpense - couponPayment;
    if (period === periods) {
      amortization = faceValue - beginning;
      interestExpense = couponPayment + amortization;
    }
    carrying = period === periods ? faceValue : beginning + amortization;
    rows.push({
      period,
      cashPaid: couponPayment,
      interestExpense,
      amortization,
      beginningCarryingValue: beginning,
      endingCarryingValue: carrying,
      unamortizedBalance: faceValue - carrying,
    });
  }
  return rows;
}

/**
 * Straight-line method: equal amortization (F − price) / N each period;
 * interest expense = cash paid ± equal amortization. Final period clamped to F.
 */
export function straightLineSchedule(
  faceValue: number,
  issuePrice: number,
  couponPayment: number,
  periods: number,
): BondScheduleRow[] {
  const rows: BondScheduleRow[] = [];
  const equalAmortization =
    periods > 0 ? (faceValue - issuePrice) / periods : 0;
  let carrying = issuePrice;
  for (let period = 1; period <= periods; period++) {
    const beginning = carrying;
    const amortization =
      period === periods ? faceValue - beginning : equalAmortization;
    carrying = period === periods ? faceValue : beginning + amortization;
    rows.push({
      period,
      cashPaid: couponPayment,
      interestExpense: couponPayment + amortization,
      amortization,
      beginningCarryingValue: beginning,
      endingCarryingValue: carrying,
      unamortizedBalance: faceValue - carrying,
    });
  }
  return rows;
}

export function compareSchedules(
  faceValue: number,
  issuePrice: number,
  effective: BondScheduleRow[],
  straightLine: BondScheduleRow[],
): BondComparisonRow[] {
  const rows: BondComparisonRow[] = [
    {
      period: 0,
      effectiveCarryingValue: issuePrice,
      straightLineCarryingValue: issuePrice,
      carryingValueSpread: 0,
      effectiveInterest: null,
      straightLineInterest: null,
      interestDifference: null,
      faceValue,
    },
  ];
  effective.forEach((ei, i) => {
    const sl = straightLine[i];
    rows.push({
      period: ei.period,
      effectiveCarryingValue: ei.endingCarryingValue,
      straightLineCarryingValue: sl.endingCarryingValue,
      carryingValueSpread: ei.endingCarryingValue - sl.endingCarryingValue,
      effectiveInterest: ei.interestExpense,
      straightLineInterest: sl.interestExpense,
      interestDifference: ei.interestExpense - sl.interestExpense,
      faceValue,
    });
  });
  return rows;
}

export function calculateBond(inputs: BondInputs): BondResult {
  const pricing = priceBond(inputs);
  const { faceValue } = inputs;
  const { issuePrice, couponPayment, effectiveRatePerPeriod, periods } =
    pricing;
  const valid =
    Number.isFinite(issuePrice) &&
    Number.isFinite(effectiveRatePerPeriod) &&
    Number.isFinite(faceValue) &&
    periods > 0;

  const effective = valid
    ? effectiveInterestSchedule(
        faceValue,
        issuePrice,
        couponPayment,
        effectiveRatePerPeriod,
        periods,
      )
    : [];
  const straightLine = valid
    ? straightLineSchedule(faceValue, issuePrice, couponPayment, periods)
    : [];
  const comparison = valid
    ? compareSchedules(faceValue, issuePrice, effective, straightLine)
    : [];

  let peak = 0;
  let peakPeriod = 0;
  for (const row of comparison) {
    if (Math.abs(row.carryingValueSpread) > Math.abs(peak)) {
      peak = row.carryingValueSpread;
      peakPeriod = row.period;
    }
  }

  return {
    pricing,
    effective,
    straightLine,
    comparison,
    totals: {
      cashPaid: couponPayment * effective.length,
      effectiveInterest: effective.reduce((s, r) => s + r.interestExpense, 0),
      straightLineInterest: straightLine.reduce(
        (s, r) => s + r.interestExpense,
        0,
      ),
      peakCarryingValueSpread: peak,
      peakSpreadPeriod: peakPeriod,
    },
  };
}

export function validateBond(inputs: BondInputs): string[] {
  const warnings: string[] = [];
  const n = inputs.years * inputs.frequency;
  if (!Number.isFinite(inputs.faceValue)) warnings.push("Enter a face value.");
  if (!Number.isFinite(inputs.couponRate))
    warnings.push("Enter a stated coupon rate.");
  if (!Number.isFinite(inputs.marketYield))
    warnings.push("Enter a market yield.");
  if (!Number.isFinite(inputs.years)) warnings.push("Enter the bond term.");
  if (inputs.faceValue <= 0) warnings.push("Face value should be positive.");
  if (inputs.years <= 0) warnings.push("Term must be greater than zero.");
  if (Number.isFinite(n) && n > 0 && Math.abs(n - Math.round(n)) > 1e-9)
    warnings.push(
      `Term × frequency = ${n.toFixed(2)} — rounded to ${Math.round(n)} whole periods.`,
    );
  if (n > MAX_BOND_PERIODS)
    warnings.push(`Schedule capped at ${MAX_BOND_PERIODS} periods.`);
  if (inputs.couponRate > 1 || inputs.marketYield > 1)
    warnings.push("Rate above 100% — still computed, double-check the input.");
  if (inputs.couponRate < 0 || inputs.marketYield < 0)
    warnings.push("Negative rate entered.");
  if (inputs.marketYield / inputs.frequency <= -1)
    warnings.push("Yield per period must be greater than -100%.");
  if (
    inputs.issuePriceOverride !== null &&
    Number.isFinite(inputs.issuePriceOverride)
  ) {
    if (inputs.issuePriceOverride <= 0)
      warnings.push("Issue price override must be positive — ignored.");
  }
  return warnings;
}
