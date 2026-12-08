import type {
  IrrResult,
  NpvIrrInputs,
  NpvIrrResult,
  NpvProfilePoint,
} from "@/types/accounting";

const MAX_ITERATIONS = 200;
const NPV_TOLERANCE = 1e-9;
const RATE_TOLERANCE = 1e-12;
/** Scan range for roots: -99% to +10,000% per period. */
const SCAN_MIN = -0.99;
const SCAN_MAX = 100;
const SCAN_STEPS = 2000;

/**
 * NPV = Σ CF_t / (1 + r)^t with CF_0 undiscounted (period 0 = today).
 * Note: Excel's NPV() discounts the first cash flow; this does not.
 */
export function npv(rate: number, cashFlows: readonly number[]): number {
  if (rate <= -1) return NaN;
  let total = 0;
  for (let t = 0; t < cashFlows.length; t++) {
    total += cashFlows[t] / Math.pow(1 + rate, t);
  }
  return total;
}

/** dNPV/dr = Σ -t * CF_t / (1 + r)^(t+1) */
export function npvDerivative(
  rate: number,
  cashFlows: readonly number[],
): number {
  let total = 0;
  for (let t = 1; t < cashFlows.length; t++) {
    total -= (t * cashFlows[t]) / Math.pow(1 + rate, t + 1);
  }
  return total;
}

/** Number of sign changes in the cash-flow sequence (zeros skipped). */
export function countSignChanges(cashFlows: readonly number[]): number {
  let changes = 0;
  let previous = 0;
  for (const cf of cashFlows) {
    if (cf === 0 || !Number.isFinite(cf)) continue;
    const sign = Math.sign(cf);
    if (previous !== 0 && sign !== previous) changes++;
    previous = sign;
  }
  return changes;
}

/**
 * Safeguarded Newton-Raphson inside a bracket [lo, hi] with NPV(lo) and
 * NPV(hi) of opposite sign: takes the Newton step when it stays inside the
 * bracket and shrinks it fast enough, otherwise bisects. Always terminates.
 */
export function solveInBracket(
  cashFlows: readonly number[],
  lo: number,
  hi: number,
): { root: number; iterations: number } | null {
  let fLo = npv(lo, cashFlows);
  const fHi = npv(hi, cashFlows);
  if (!Number.isFinite(fLo) || !Number.isFinite(fHi)) return null;
  if (fLo === 0) return { root: lo, iterations: 0 };
  if (fHi === 0) return { root: hi, iterations: 0 };
  if (Math.sign(fLo) === Math.sign(fHi)) return null;

  let x = (lo + hi) / 2;
  for (let i = 1; i <= MAX_ITERATIONS; i++) {
    const fx = npv(x, cashFlows);
    if (Math.abs(fx) < NPV_TOLERANCE || hi - lo < RATE_TOLERANCE) {
      return { root: x, iterations: i };
    }
    // Tighten the bracket.
    if (Math.sign(fx) === Math.sign(fLo)) {
      lo = x;
      fLo = fx;
    } else {
      hi = x;
    }
    const d = npvDerivative(x, cashFlows);
    const newton = d !== 0 ? x - fx / d : NaN;
    x =
      Number.isFinite(newton) && newton > lo && newton < hi
        ? newton
        : (lo + hi) / 2;
  }
  return { root: x, iterations: MAX_ITERATIONS };
}

/** Plain Newton-Raphson from a guess (used for tangent/double roots). */
function newtonFrom(
  cashFlows: readonly number[],
  guess: number,
): { root: number; iterations: number } | null {
  let x = guess;
  for (let i = 1; i <= MAX_ITERATIONS; i++) {
    const fx = npv(x, cashFlows);
    if (!Number.isFinite(fx)) return null;
    if (Math.abs(fx) < NPV_TOLERANCE) return { root: x, iterations: i };
    const d = npvDerivative(x, cashFlows);
    if (d === 0 || !Number.isFinite(d)) return null;
    const next = x - fx / d;
    if (!Number.isFinite(next) || next <= -1) return null;
    if (Math.abs(next - x) < RATE_TOLERANCE) {
      return Math.abs(npv(next, cashFlows)) < 1e-6
        ? { root: next, iterations: i }
        : null;
    }
    x = next;
  }
  return null;
}

function scanRates(): number[] {
  // Uniform in ln(1 + r) so both small and very large rates are sampled.
  const a = Math.log(1 + SCAN_MIN);
  const b = Math.log(1 + SCAN_MAX);
  const rates: number[] = [];
  for (let k = 0; k <= SCAN_STEPS; k++)
    rates.push(Math.exp(a + ((b - a) * k) / SCAN_STEPS) - 1);
  return rates;
}

/**
 * IRR solver. Finds every root in [-99%, 10,000%] by scanning for NPV sign
 * changes, then refines each bracket with safeguarded Newton / bisection.
 * Never loops forever: the scan and each refinement are bounded.
 */
export function irr(cashFlows: readonly number[], guess = 0.1): IrrResult {
  const flows = cashFlows.filter((cf) => Number.isFinite(cf));
  const signChanges = countSignChanges(flows);
  const base = { roots: [] as number[], signChanges, iterations: 0 };

  if (flows.length < 2 || flows.length !== cashFlows.length) {
    return {
      ...base,
      status: "invalid",
      irr: null,
      message: "Enter at least two valid cash flows.",
    };
  }
  if (signChanges === 0) {
    return {
      ...base,
      status: "no-sign-change",
      irr: null,
      message:
        "No IRR exists: cash flows never change sign (need at least one outflow and one inflow).",
    };
  }

  const roots: number[] = [];
  let iterations = 0;
  const rates = scanRates();
  let prevRate = rates[0];
  let prevNpv = npv(prevRate, flows);
  for (let k = 1; k < rates.length; k++) {
    const rate = rates[k];
    const value = npv(rate, flows);
    if (Number.isFinite(prevNpv) && Number.isFinite(value)) {
      if (prevNpv === 0) {
        roots.push(prevRate);
      } else if (Math.sign(prevNpv) !== Math.sign(value) && value !== 0) {
        const solved = solveInBracket(flows, prevRate, rate);
        if (solved) {
          roots.push(solved.root);
          iterations += solved.iterations;
        }
      }
    }
    prevRate = rate;
    prevNpv = value;
  }

  // Tangent (even-multiplicity) roots don't produce a sign change in NPV.
  if (roots.length === 0) {
    const solved = newtonFrom(flows, guess);
    if (solved && solved.root > SCAN_MIN - 1e-9) {
      roots.push(solved.root);
      iterations += solved.iterations;
    }
  }

  const unique = roots
    .sort((a, b) => a - b)
    .filter((r, i, arr) => i === 0 || Math.abs(r - arr[i - 1]) > 1e-7);

  if (unique.length === 0) {
    return {
      ...base,
      iterations,
      status: "not-found",
      irr: null,
      message:
        "No real IRR found between -99% and 10,000% per period (NPV never crosses zero).",
    };
  }

  const primary = unique.reduce((best, r) =>
    Math.abs(r - guess) < Math.abs(best - guess) ? r : best,
  );
  const multiple = unique.length > 1;
  return {
    roots: unique,
    signChanges,
    iterations,
    status: multiple ? "multiple" : "unique",
    irr: primary,
    message: multiple
      ? `Multiple IRRs (${unique.length}) — ${signChanges} sign changes in the cash flows. IRR is ambiguous; rely on NPV.`
      : signChanges > 1
        ? `Unique IRR found despite ${signChanges} sign changes.`
        : "Unique IRR (one sign change).",
  };
}

export function npvProfile(
  cashFlows: readonly number[],
  minRate = 0,
  maxRate = 0.5,
  points = 51,
): NpvProfilePoint[] {
  const profile: NpvProfilePoint[] = [];
  for (let k = 0; k < points; k++) {
    const rate = minRate + ((maxRate - minRate) * k) / (points - 1);
    profile.push({ rate, npv: npv(rate, cashFlows) });
  }
  return profile;
}

export function calculateNpvIrr(inputs: NpvIrrInputs): NpvIrrResult {
  const { discountRate, cashFlows } = inputs;
  const presentValues = cashFlows.map((cf, t) =>
    discountRate > -1 ? cf / Math.pow(1 + discountRate, t) : NaN,
  );
  const pvInflows = presentValues.reduce((s, v) => (v > 0 ? s + v : s), 0);
  const pvOutflows = presentValues.reduce((s, v) => (v < 0 ? s - v : s), 0);
  const irrResult = irr(
    cashFlows,
    Number.isFinite(discountRate) ? discountRate : 0.1,
  );

  // Profile range: cover the discount rate and IRR with headroom.
  const anchors = [0, discountRate, ...(irrResult.roots ?? [])].filter(
    (r) => Number.isFinite(r) && r > -0.99 && r < 5,
  );
  const hi = Math.max(0.3, ...anchors.map((r) => r * 1.5 + 0.05));
  const lo = Math.min(0, ...anchors.map((r) => (r < 0 ? r * 1.2 : 0)));

  return {
    npv: npv(discountRate, cashFlows),
    presentValues,
    pvInflows,
    pvOutflows,
    profitabilityIndex: pvOutflows > 0 ? pvInflows / pvOutflows : null,
    irr: irrResult,
    profile: npvProfile(cashFlows, Math.max(lo, -0.95), hi),
  };
}

export function validateNpvIrr(inputs: NpvIrrInputs): string[] {
  const warnings: string[] = [];
  if (!Number.isFinite(inputs.discountRate))
    warnings.push("Enter a discount rate.");
  if (inputs.discountRate <= -1)
    warnings.push("Discount rate must be greater than -100%.");
  if (inputs.discountRate > 1)
    warnings.push("Discount rate exceeds 100% — still computed.");
  if (inputs.cashFlows.some((cf) => !Number.isFinite(cf)))
    warnings.push(
      "One or more cash flows are blank — enter 0 for empty periods.",
    );
  if (inputs.cashFlows.length < 2)
    warnings.push("Add at least two periods of cash flows.");
  return warnings;
}
