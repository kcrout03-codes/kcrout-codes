import type {
  DepreciationInputs,
  DepreciationMethod,
  DepreciationResult,
  DepreciationScheduleRow,
  FirstYearConvention,
  MacrsClass,
} from "@/types/accounting";

const EPS = 1e-9;

export const DEPRECIATION_METHOD_LABELS: Record<DepreciationMethod, string> = {
  SL: "Straight-Line",
  DDB: "Double Declining Balance (200%)",
  DB150: "150% Declining Balance",
  SYD: "Sum-of-the-Years'-Digits",
  MACRS: "IRS MACRS (Half-Year)",
};

/**
 * IRS Publication 946, Table A-1 — General Depreciation System, 200% / 150%
 * declining balance switching to straight line, half-year convention.
 * A class-life of N years is recovered over N + 1 tax years.
 */
export const MACRS_HALF_YEAR_RATES: Readonly<
  Record<MacrsClass, readonly number[]>
> = {
  3: [0.3333, 0.4445, 0.1481, 0.0741],
  5: [0.2, 0.32, 0.192, 0.1152, 0.1152, 0.0576],
  7: [0.1429, 0.2449, 0.1749, 0.1249, 0.0893, 0.0892, 0.0893, 0.0446],
  15: [
    0.05, 0.095, 0.0855, 0.077, 0.0693, 0.0623, 0.059, 0.059, 0.0591, 0.059,
    0.0591, 0.059, 0.0591, 0.059, 0.0591, 0.0295,
  ],
};

export const MACRS_CLASSES: readonly MacrsClass[] = [3, 5, 7, 15];

/** Fraction of a full year the asset is in service during fiscal year 1. */
export function firstYearFraction(
  convention: FirstYearConvention,
  firstYearMonths: number,
): number {
  if (convention === "half-year") return 0.5;
  if (convention === "partial") {
    const months = Number.isFinite(firstYearMonths) ? firstYearMonths : 12;
    return Math.min(12, Math.max(1, months)) / 12;
  }
  return 1;
}

/** Straight-line annual amount: (Cost - Salvage) / Useful Life. */
export function straightLineAnnual(
  cost: number,
  salvageValue: number,
  usefulLife: number,
): number {
  return (cost - salvageValue) / usefulLife;
}

/** Declining-balance rate: factor / life (2 / L for DDB, 1.5 / L for 150%DB). */
export function decliningBalanceRate(
  factor: number,
  usefulLife: number,
): number {
  return factor / usefulLife;
}

/** SYD amount for life-year j (1-indexed): base * (L - j + 1) / (L(L+1)/2). */
function sydLifeYearAmount(base: number, life: number, j: number): number {
  if (j < 1 || j > life) return 0;
  return (base * (life - j + 1)) / ((life * (life + 1)) / 2);
}

/**
 * Allocates SYD life-year amounts to a slice [from, to] of the asset's life,
 * which is how a partial first fiscal year spreads across two life-years.
 */
function sydForSpan(
  base: number,
  life: number,
  from: number,
  to: number,
): number {
  let total = 0;
  for (let j = Math.floor(from) + 1; j - 1 < to - EPS && j <= life; j++) {
    const overlap = Math.min(to, j) - Math.max(from, j - 1);
    if (overlap > 0) total += sydLifeYearAmount(base, life, j) * overlap;
  }
  return total;
}

function gaapSchedule(inputs: DepreciationInputs): DepreciationResult {
  const { cost, salvageValue, method, switchToStraightLine } = inputs;
  const life =
    method === "SYD"
      ? Math.max(1, Math.round(inputs.usefulLife))
      : inputs.usefulLife;
  const base = cost - salvageValue;
  const f = Math.min(
    firstYearFraction(inputs.convention, inputs.firstYearMonths),
    life,
  );
  const dbFactor = method === "DDB" ? 2 : method === "DB150" ? 1.5 : 0;
  const dbRate = dbFactor ? decliningBalanceRate(dbFactor, life) : 0;

  const schedule: DepreciationScheduleRow[] = [];
  let bookValue = cost;
  let accumulated = 0;
  let elapsed = 0;
  let switched = false;
  let switchYear: number | null = null;
  const maxYears = Math.ceil(life) + 1;

  for (let year = 1; elapsed < life - EPS && year <= maxYears; year++) {
    const yearFrac = year === 1 ? f : Math.min(1, life - elapsed);
    const isLast = elapsed + yearFrac >= life - EPS;
    const beginning = bookValue;
    const remainingDepreciable = Math.max(beginning - salvageValue, 0);
    let depreciation: number;
    let note: string | undefined;

    switch (method) {
      case "SL":
        depreciation = isLast ? remainingDepreciable : (base / life) * yearFrac;
        break;
      case "SYD":
        depreciation = isLast
          ? remainingDepreciable
          : sydForSpan(base, life, elapsed, elapsed + yearFrac);
        break;
      default: {
        // Declining balance on beginning book value (salvage NOT deducted).
        const db = beginning * dbRate * yearFrac;
        const remainingLife = life - elapsed;
        const sl = (remainingDepreciable / remainingLife) * yearFrac;
        if (switchToStraightLine && (switched || sl > db)) {
          if (!switched) {
            switched = true;
            switchYear = year;
            note = "Switched to straight-line";
          }
          depreciation = sl;
        } else {
          depreciation = db;
        }
        if (isLast && depreciation < remainingDepreciable - EPS) {
          depreciation = remainingDepreciable;
          note = note ?? "Final year: depreciate to salvage";
        }
      }
    }

    // Salvage floor: book value can never drop below salvage value.
    if (depreciation > remainingDepreciable) {
      depreciation = remainingDepreciable;
      if (method !== "SL" && method !== "SYD" && remainingDepreciable > 0)
        note = note ?? "Clamped at salvage value";
    }
    if (depreciation < 0 || remainingDepreciable === 0) depreciation = 0;
    if (remainingDepreciable === 0 && !note) note = "At salvage value";

    accumulated += depreciation;
    bookValue = beginning - depreciation;
    const rate =
      method === "SL" || method === "SYD"
        ? base !== 0
          ? depreciation / base
          : 0
        : beginning !== 0
          ? depreciation / beginning
          : 0;

    schedule.push({
      year,
      beginningBookValue: beginning,
      rate,
      depreciation,
      accumulatedDepreciation: accumulated,
      endingBookValue: bookValue,
      note,
    });
    elapsed += yearFrac;
  }

  return {
    method,
    basis: "book",
    depreciableBase: base,
    totalDepreciation: accumulated,
    schedule,
    switchYear,
    macrsRates: [],
  };
}

/** MACRS: basis × table rate; salvage value is ignored for tax depreciation. */
export function macrsSchedule(
  cost: number,
  macrsClass: MacrsClass,
): DepreciationResult {
  const rates = MACRS_HALF_YEAR_RATES[macrsClass];
  const schedule: DepreciationScheduleRow[] = [];
  let accumulated = 0;
  rates.forEach((rate, index) => {
    const beginning = cost - accumulated;
    const depreciation = cost * rate;
    accumulated += depreciation;
    let ending = cost - accumulated;
    if (Math.abs(ending) < Math.abs(cost) * 1e-9) ending = 0;
    schedule.push({
      year: index + 1,
      beginningBookValue: beginning,
      rate,
      depreciation,
      accumulatedDepreciation: accumulated,
      endingBookValue: ending,
      note:
        index === 0 || index === rates.length - 1
          ? "Half-year convention"
          : undefined,
    });
  });
  return {
    method: "MACRS",
    basis: "tax",
    depreciableBase: cost,
    totalDepreciation: accumulated,
    schedule,
    switchYear: null,
    macrsRates: rates,
  };
}

export function calculateDepreciation(
  inputs: DepreciationInputs,
): DepreciationResult {
  if (inputs.method === "MACRS")
    return macrsSchedule(inputs.cost, inputs.macrsClass);
  const empty: DepreciationResult = {
    method: inputs.method,
    basis: "book",
    depreciableBase: inputs.cost - inputs.salvageValue,
    totalDepreciation: 0,
    schedule: [],
    switchYear: null,
    macrsRates: [],
  };
  if (
    !Number.isFinite(inputs.cost) ||
    !Number.isFinite(inputs.salvageValue) ||
    !Number.isFinite(inputs.usefulLife) ||
    inputs.usefulLife <= 0 ||
    inputs.usefulLife > 200
  )
    return empty;
  return gaapSchedule(inputs);
}

export function validateDepreciation(inputs: DepreciationInputs): string[] {
  const warnings: string[] = [];
  if (!Number.isFinite(inputs.cost))
    warnings.push("Enter a depreciable cost basis.");
  if (inputs.cost < 0) warnings.push("Cost basis is negative.");
  if (inputs.method !== "MACRS") {
    if (!Number.isFinite(inputs.salvageValue))
      warnings.push("Enter a salvage value (0 if none).");
    if (!Number.isFinite(inputs.usefulLife) || inputs.usefulLife <= 0)
      warnings.push("Useful life must be greater than zero.");
    if (inputs.usefulLife > 200)
      warnings.push("Useful life above 200 years is not supported.");
    if (inputs.salvageValue > inputs.cost)
      warnings.push(
        "Salvage value exceeds cost basis — no depreciation is recorded.",
      );
    if (inputs.salvageValue < 0) warnings.push("Salvage value is negative.");
    if (inputs.method === "SYD" && !Number.isInteger(inputs.usefulLife))
      warnings.push(
        "SYD requires a whole-year life — rounded to the nearest year.",
      );
  } else if (inputs.salvageValue > 0) {
    warnings.push(
      "MACRS ignores salvage value: the full basis is recovered for tax.",
    );
  }
  return warnings;
}
