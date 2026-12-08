import { describe, expect, it } from "vitest";
import {
  MACRS_CLASSES,
  MACRS_HALF_YEAR_RATES,
  calculateDepreciation,
  decliningBalanceRate,
  macrsSchedule,
  straightLineAnnual,
  validateDepreciation,
} from "@/utils/depreciation";
import type { DepreciationInputs, MacrsClass } from "@/types/accounting";

const base: DepreciationInputs = {
  cost: 10_000,
  salvageValue: 1_000,
  usefulLife: 5,
  method: "SL",
  switchToStraightLine: false,
  convention: "full",
  firstYearMonths: 12,
  macrsClass: 5,
};

const amounts = (inputs: DepreciationInputs) =>
  calculateDepreciation(inputs).schedule.map((r) => r.depreciation);

function expectAmounts(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((value, i) => expect(actual[i]).toBeCloseTo(value, 6));
}

describe("straight-line", () => {
  it("(Cost − Salvage) / Life each year", () => {
    expect(straightLineAnnual(10_000, 1_000, 5)).toBe(1_800);
    expectAmounts(amounts(base), [1800, 1800, 1800, 1800, 1800]);
    const last = calculateDepreciation(base).schedule.at(-1)!;
    expect(last.endingBookValue).toBeCloseTo(1_000, 8);
    expect(last.accumulatedDepreciation).toBeCloseTo(9_000, 8);
  });

  it("half-year convention spreads the schedule over life + 1 years", () => {
    expectAmounts(
      amounts({ ...base, salvageValue: 0, convention: "half-year" }),
      [1000, 2000, 2000, 2000, 2000, 1000],
    );
  });

  it("partial first year prorates by months in service", () => {
    // 3 months in year 1
    expectAmounts(
      amounts({
        ...base,
        salvageValue: 0,
        convention: "partial",
        firstYearMonths: 3,
      }),
      [500, 2000, 2000, 2000, 2000, 1500],
    );
  });
});

describe("double declining balance", () => {
  const ddb: DepreciationInputs = { ...base, method: "DDB" };

  it("applies 2 / life to beginning book value (salvage not deducted)", () => {
    expect(decliningBalanceRate(2, 5)).toBe(0.4);
    const schedule = calculateDepreciation(ddb).schedule;
    expect(schedule[0].depreciation).toBe(4_000); // 10,000 × 40%, not 9,000 × 40%
    expect(schedule[1].depreciation).toBeCloseTo(2_400, 10);
    expect(schedule[2].depreciation).toBeCloseTo(1_440, 10);
    expect(schedule[3].depreciation).toBeCloseTo(864, 10);
  });

  it("final year depreciates down to salvage", () => {
    const schedule = calculateDepreciation(ddb).schedule;
    expect(schedule[4].depreciation).toBeCloseTo(296, 8);
    expect(schedule[4].endingBookValue).toBeCloseTo(1_000, 8);
  });

  it("never drops below salvage and records $0 once salvage is reached", () => {
    const schedule = calculateDepreciation({
      ...ddb,
      salvageValue: 3_000,
    }).schedule;
    expectAmounts(
      schedule.map((r) => r.depreciation),
      [4000, 2400, 600, 0, 0],
    );
    for (const row of schedule)
      expect(row.endingBookValue).toBeGreaterThanOrEqual(3_000 - 1e-9);
    expect(schedule[3].beginningBookValue).toBeCloseTo(3_000, 10);
    expect(schedule[3].depreciation).toBe(0);
    expect(schedule[4].depreciation).toBe(0);
  });

  it("auto-switches to straight-line when it exceeds DDB", () => {
    const noSwitch = calculateDepreciation({ ...ddb, salvageValue: 0 });
    expectAmounts(
      noSwitch.schedule.map((r) => r.depreciation),
      [4000, 2400, 1440, 864, 1296],
    );
    expect(noSwitch.switchYear).toBeNull();

    const withSwitch = calculateDepreciation({
      ...ddb,
      salvageValue: 0,
      switchToStraightLine: true,
    });
    expectAmounts(
      withSwitch.schedule.map((r) => r.depreciation),
      [4000, 2400, 1440, 1080, 1080],
    );
    expect(withSwitch.switchYear).toBe(4);
    expect(withSwitch.schedule.at(-1)!.endingBookValue).toBeCloseTo(0, 8);
  });

  it("does not switch when DDB stays larger than straight-line", () => {
    const r = calculateDepreciation({ ...ddb, switchToStraightLine: true });
    expect(r.switchYear).toBeNull();
    expectAmounts(
      r.schedule.map((x) => x.depreciation),
      [4000, 2400, 1440, 864, 296],
    );
  });

  it("150% declining balance uses 1.5 / life", () => {
    const r = calculateDepreciation({
      ...base,
      method: "DB150",
      salvageValue: 0,
      usefulLife: 10,
    });
    expect(r.schedule[0].depreciation).toBeCloseTo(1_500, 10);
    expect(r.schedule[1].depreciation).toBeCloseTo(1_275, 10);
    expect(r.schedule.at(-1)!.endingBookValue).toBeCloseTo(0, 8);
  });
});

describe("sum-of-the-years'-digits", () => {
  it("allocates (remaining life / SYD) of the depreciable base", () => {
    expectAmounts(
      amounts({ ...base, method: "SYD", cost: 15_000, salvageValue: 0 }),
      [5000, 4000, 3000, 2000, 1000],
    );
  });
});

describe("IRS MACRS half-year (Pub. 946 Table A-1)", () => {
  const expected: Record<MacrsClass, number[]> = {
    3: [0.3333, 0.4445, 0.1481, 0.0741],
    5: [0.2, 0.32, 0.192, 0.1152, 0.1152, 0.0576],
    7: [0.1429, 0.2449, 0.1749, 0.1249, 0.0893, 0.0892, 0.0893, 0.0446],
    15: [
      0.05, 0.095, 0.0855, 0.077, 0.0693, 0.0623, 0.059, 0.059, 0.0591, 0.059,
      0.0591, 0.059, 0.0591, 0.059, 0.0591, 0.0295,
    ],
  };

  it.each(MACRS_CLASSES)(
    "%s-year table matches IRS percentages and sums to 1.0000",
    (cls) => {
      const rates = MACRS_HALF_YEAR_RATES[cls];
      expect([...rates]).toEqual(expected[cls]);
      expect(rates.reduce((s, r) => s + r, 0)).toBeCloseTo(1, 10);
    },
  );

  it.each(MACRS_CLASSES)(
    "%s-year property recovers over N + 1 years",
    (cls) => {
      const result = macrsSchedule(100_000, cls);
      expect(result.schedule).toHaveLength(cls + 1);
      result.schedule.forEach((row, i) => {
        expect(row.depreciation).toBeCloseTo(100_000 * expected[cls][i], 8);
      });
      expect(result.totalDepreciation).toBeCloseTo(100_000, 6);
      expect(result.schedule.at(-1)!.endingBookValue).toBeCloseTo(0, 6);
      expect(result.basis).toBe("tax");
    },
  );

  it("produces exact dollar amounts for 5-year property", () => {
    expectAmounts(
      macrsSchedule(100_000, 5).schedule.map((r) => r.depreciation),
      [20_000, 32_000, 19_200, 11_520, 11_520, 5_760],
    );
  });

  it("ignores salvage value (tax basis) and warns about it", () => {
    const inputs: DepreciationInputs = {
      ...base,
      method: "MACRS",
      macrsClass: 7,
      salvageValue: 5_000,
    };
    expect(calculateDepreciation(inputs).totalDepreciation).toBeCloseTo(
      10_000,
      6,
    );
    expect(
      validateDepreciation(inputs).some((w) => w.includes("salvage")),
    ).toBe(true);
  });
});

describe("validation", () => {
  it("warns when salvage exceeds cost but still returns a (zero) schedule", () => {
    const inputs = { ...base, salvageValue: 12_000 };
    expect(
      validateDepreciation(inputs).some((w) => w.includes("exceeds cost")),
    ).toBe(true);
    expect(amounts(inputs).every((d) => d === 0)).toBe(true);
  });
});
