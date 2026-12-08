import type { ModuleInputs, ModuleType } from "../types/accounting";

/** Blank-slate inputs used by "Reset". */
export const DEFAULT_INPUTS: { [M in ModuleType]: ModuleInputs[M] } = {
  "lump-sum": {
    solveFor: "fv",
    amount: 0,
    annualRate: 0,
    compounding: 1,
    periodMode: "years",
    years: 0,
    totalPeriods: 0,
  },
  annuity: { type: "ordinary", payment: 0, ratePerPeriod: 0, periods: 0 },
  loan: {
    principal: 0,
    annualRate: 0,
    term: 0,
    termUnit: "years",
    paymentsPerYear: 12,
  },
  depreciation: {
    cost: 0,
    salvageValue: 0,
    usefulLife: 5,
    method: "SL",
    switchToStraightLine: false,
    convention: "full",
    firstYearMonths: 12,
    macrsClass: 5,
  },
  "npv-irr": { discountRate: 0, cashFlows: [0, 0] },
  bond: {
    faceValue: 0,
    couponRate: 0,
    marketYield: 0,
    years: 0,
    frequency: 2,
    issuePriceOverride: null,
  },
};

/** Textbook-style examples used by "Load Sample Data" and the DB seed. */
export const SAMPLE_INPUTS: { [M in ModuleType]: ModuleInputs[M] } = {
  "lump-sum": {
    solveFor: "fv",
    amount: 10_000,
    annualRate: 0.06,
    compounding: 12,
    periodMode: "years",
    years: 10,
    totalPeriods: 120,
  },
  annuity: {
    type: "ordinary",
    payment: 1_000,
    ratePerPeriod: 0.05,
    periods: 10,
  },
  loan: {
    principal: 250_000,
    annualRate: 0.065,
    term: 30,
    termUnit: "years",
    paymentsPerYear: 12,
  },
  depreciation: {
    cost: 50_000,
    salvageValue: 5_000,
    usefulLife: 5,
    method: "DDB",
    switchToStraightLine: true,
    convention: "full",
    firstYearMonths: 12,
    macrsClass: 5,
  },
  "npv-irr": {
    discountRate: 0.1,
    cashFlows: [-50_000, 12_000, 15_000, 18_000, 20_000, 10_000],
  },
  bond: {
    faceValue: 100_000,
    couponRate: 0.08,
    marketYield: 0.1,
    years: 5,
    frequency: 2,
    issuePriceOverride: null,
  },
};

export function cloneInputs<M extends ModuleType>(
  inputs: ModuleInputs[M],
): ModuleInputs[M] {
  return JSON.parse(JSON.stringify(inputs)) as ModuleInputs[M];
}
