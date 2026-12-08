/**
 * Shared types for the six calculators, their schedules, chart points and the
 * saved-scenario payloads persisted to Neon.
 *
 * Convention: every rate in these types is a DECIMAL (0.05 = 5%). The UI is
 * responsible for presenting rates as percentages.
 */

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

export const MODULE_TYPES = [
  "lump-sum",
  "annuity",
  "loan",
  "depreciation",
  "npv-irr",
  "bond",
] as const;

export type ModuleType = (typeof MODULE_TYPES)[number];

export const MODULE_LABELS: Record<ModuleType, string> = {
  "lump-sum": "PV / FV Lump Sum",
  annuity: "Annuities",
  loan: "Loan Amortization",
  depreciation: "Depreciation",
  "npv-irr": "NPV & IRR",
  bond: "Bond Amortization",
};

/** Compounding / payment frequencies per year. */
export type CompoundingFrequency = 1 | 2 | 4 | 12 | 365;

// ---------------------------------------------------------------------------
// 1. Lump sum
// ---------------------------------------------------------------------------

export type LumpSumSolveFor = "fv" | "pv";
export type PeriodInputMode = "years" | "periods";

export interface LumpSumInputs {
  solveFor: LumpSumSolveFor;
  /** Known amount: PV when solving for FV, FV when solving for PV. */
  amount: number;
  /** Annual nominal rate (decimal). */
  annualRate: number;
  /** Compounding periods per year (m). */
  compounding: CompoundingFrequency;
  periodMode: PeriodInputMode;
  /** Years (n) — used when periodMode === "years". */
  years: number;
  /** Total compounding periods — used when periodMode === "periods". */
  totalPeriods: number;
}

export interface LumpSumResult {
  presentValue: number;
  futureValue: number;
  ratePerPeriod: number;
  totalPeriods: number;
  /** (1 + r/m)^(n*m) */
  growthFactor: number;
  /** 1 / growthFactor */
  discountFactor: number;
  totalInterest: number;
  /** Value at each whole period 0..N (capped for chart readability). */
  timeline: ValuePoint[];
}

export interface ValuePoint {
  period: number;
  value: number;
}

// ---------------------------------------------------------------------------
// 2. Annuity
// ---------------------------------------------------------------------------

export type AnnuityType = "ordinary" | "due";

export interface AnnuityInputs {
  type: AnnuityType;
  payment: number;
  /** Rate per period (decimal). */
  ratePerPeriod: number;
  periods: number;
}

export interface AnnuityResult {
  type: AnnuityType;
  presentValue: number;
  futureValue: number;
  /** Ordinary-annuity PV factor: (1 - (1+i)^-n) / i */
  pvFactor: number;
  /** Ordinary-annuity FV factor: ((1+i)^n - 1) / i */
  fvFactor: number;
  /** 1 for ordinary, (1 + i) for annuity due. */
  timingMultiplier: number;
  totalPayments: number;
  totalInterest: number;
  schedule: AnnuityScheduleRow[];
}

export interface AnnuityScheduleRow {
  period: number;
  beginningBalance: number;
  payment: number;
  interest: number;
  endingBalance: number;
}

// ---------------------------------------------------------------------------
// 3. Loan
// ---------------------------------------------------------------------------

export type TermUnit = "years" | "months";
export type PaymentFrequency = 1 | 2 | 4 | 12 | 26 | 52;

export interface LoanInputs {
  principal: number;
  annualRate: number;
  term: number;
  termUnit: TermUnit;
  paymentsPerYear: PaymentFrequency;
}

export interface LoanScheduleRow {
  period: number;
  beginningBalance: number;
  payment: number;
  interest: number;
  principal: number;
  endingBalance: number;
  cumulativeInterest: number;
}

export interface LoanResult {
  periodicPayment: number;
  ratePerPeriod: number;
  numberOfPayments: number;
  totalPaid: number;
  totalInterest: number;
  schedule: LoanScheduleRow[];
}

// ---------------------------------------------------------------------------
// 4. Depreciation
// ---------------------------------------------------------------------------

export type DepreciationMethod = "SL" | "DDB" | "DB150" | "SYD" | "MACRS";
export type MacrsClass = 3 | 5 | 7 | 15;
export type FirstYearConvention = "full" | "half-year" | "partial";

export interface DepreciationInputs {
  cost: number;
  salvageValue: number;
  usefulLife: number;
  method: DepreciationMethod;
  /** Declining-balance only: switch to straight-line when it yields more. */
  switchToStraightLine: boolean;
  /** Non-MACRS first-year convention. */
  convention: FirstYearConvention;
  /** Months in service in the first fiscal year (partial convention). */
  firstYearMonths: number;
  macrsClass: MacrsClass;
}

export interface DepreciationScheduleRow {
  year: number;
  beginningBookValue: number;
  /** Rate actually applied this year (DB rate, SL share, SYD fraction or MACRS %). */
  rate: number;
  depreciation: number;
  accumulatedDepreciation: number;
  endingBookValue: number;
  note?: string;
}

export interface DepreciationResult {
  method: DepreciationMethod;
  basis: "book" | "tax";
  depreciableBase: number;
  totalDepreciation: number;
  schedule: DepreciationScheduleRow[];
  /** Year in which the declining-balance schedule switched to straight-line. */
  switchYear: number | null;
  /** MACRS percentages used (empty for GAAP methods). */
  macrsRates: readonly number[];
}

// ---------------------------------------------------------------------------
// 5. NPV & IRR
// ---------------------------------------------------------------------------

export interface NpvIrrInputs {
  discountRate: number;
  /** Cash flows for periods 0..N. */
  cashFlows: number[];
}

export type IrrStatus =
  "unique" | "multiple" | "no-sign-change" | "not-found" | "invalid";

export interface IrrResult {
  status: IrrStatus;
  /** Primary IRR (closest to the discount-rate guess) or null. */
  irr: number | null;
  /** All roots found in the scanned range, ascending. */
  roots: number[];
  signChanges: number;
  iterations: number;
  message: string;
}

export interface NpvProfilePoint {
  rate: number;
  npv: number;
}

export interface NpvIrrResult {
  npv: number;
  presentValues: number[];
  pvInflows: number;
  pvOutflows: number;
  profitabilityIndex: number | null;
  irr: IrrResult;
  profile: NpvProfilePoint[];
}

// ---------------------------------------------------------------------------
// 6. Bonds
// ---------------------------------------------------------------------------

export type CouponFrequency = 1 | 2 | 4;
export type BondViewMode = "effective" | "straight-line" | "compare";
export type BondClassification = "Discount" | "Premium" | "Par";

export interface BondInputs {
  faceValue: number;
  couponRate: number;
  marketYield: number;
  years: number;
  frequency: CouponFrequency;
  /** Optional issue price; when set the effective rate is solved from it. */
  issuePriceOverride: number | null;
}

export interface BondPricing {
  couponPayment: number;
  ratePerPeriod: number;
  periods: number;
  /** Price implied by the market yield. */
  computedPrice: number;
  /** Price used for the schedules (override when supplied). */
  issuePrice: number;
  /** Effective periodic rate consistent with issuePrice. */
  effectiveRatePerPeriod: number;
  /** Annualized effective (nominal) yield: effectiveRatePerPeriod * p. */
  effectiveAnnualYield: number;
  classification: BondClassification;
  /** issuePrice - faceValue (negative = discount, positive = premium). */
  premiumOrDiscount: number;
  usedOverride: boolean;
}

export interface BondScheduleRow {
  period: number;
  cashPaid: number;
  interestExpense: number;
  /** Signed: + increases carrying value (discount), - decreases (premium). */
  amortization: number;
  beginningCarryingValue: number;
  endingCarryingValue: number;
  unamortizedBalance: number;
}

export interface BondComparisonRow {
  period: number;
  effectiveCarryingValue: number;
  straightLineCarryingValue: number;
  carryingValueSpread: number;
  effectiveInterest: number | null;
  straightLineInterest: number | null;
  interestDifference: number | null;
  faceValue: number;
}

export interface BondResult {
  pricing: BondPricing;
  effective: BondScheduleRow[];
  straightLine: BondScheduleRow[];
  comparison: BondComparisonRow[];
  totals: {
    cashPaid: number;
    effectiveInterest: number;
    straightLineInterest: number;
    /** Signed spread (effective - straight-line) with the largest magnitude. */
    peakCarryingValueSpread: number;
    peakSpreadPeriod: number;
  };
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export type ModuleInputs = {
  "lump-sum": LumpSumInputs;
  annuity: AnnuityInputs;
  loan: LoanInputs;
  depreciation: DepreciationInputs;
  "npv-irr": NpvIrrInputs;
  bond: BondInputs;
};

export interface SavedCalculation<M extends ModuleType = ModuleType> {
  id: string;
  moduleType: M;
  title: string;
  inputs: ModuleInputs[M];
  results: Record<string, unknown>;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveCalculationPayload<M extends ModuleType = ModuleType> {
  moduleType: M;
  title: string;
  inputs: ModuleInputs[M];
  results: Record<string, unknown>;
  notes?: string;
}

export type UpdateCalculationPayload = Partial<
  Pick<SaveCalculationPayload, "title" | "inputs" | "results" | "notes">
>;

export type PersistenceMode = "checking" | "neon" | "local" | "error";
