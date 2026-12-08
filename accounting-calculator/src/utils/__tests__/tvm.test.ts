import { describe, expect, it } from "vitest";
import {
  calculateAnnuity,
  calculateLumpSum,
  futureValueAnnuity,
  futureValueLumpSum,
  fvAnnuityFactor,
  presentValueAnnuity,
  presentValueLumpSum,
  pvAnnuityFactor,
  validateLumpSum,
} from "@/utils/tvm";
import type { LumpSumInputs } from "@/types/accounting";

const baseLump: LumpSumInputs = {
  solveFor: "fv",
  amount: 1000,
  annualRate: 0.08,
  compounding: 1,
  periodMode: "years",
  years: 5,
  totalPeriods: 0,
};

describe("lump-sum future value", () => {
  it("compounds annually (m = 1)", () => {
    expect(futureValueLumpSum(1000, 0.1, 5, 1)).toBeCloseTo(1610.51, 2);
  });

  it("compounds quarterly (m = 4)", () => {
    // 1000 * 1.02^20
    expect(futureValueLumpSum(1000, 0.08, 5, 4)).toBeCloseTo(1485.947396, 5);
  });

  it("compounds monthly (m = 12)", () => {
    // 1000 * 1.01^12
    expect(futureValueLumpSum(1000, 0.12, 1, 12)).toBeCloseTo(1126.82503, 5);
  });

  it("returns the principal when the rate is zero", () => {
    expect(futureValueLumpSum(2500, 0, 30, 12)).toBe(2500);
  });
});

describe("lump-sum present value", () => {
  it("discounts annually (m = 1)", () => {
    expect(presentValueLumpSum(1610.51, 0.1, 5, 1)).toBeCloseTo(1000, 2);
  });

  it("discounts quarterly (m = 4)", () => {
    expect(presentValueLumpSum(10000, 0.08, 5, 4)).toBeCloseTo(6729.713331, 5);
  });

  it("discounts monthly (m = 12)", () => {
    // 10000 / 1.005^120
    expect(presentValueLumpSum(10000, 0.06, 10, 12)).toBeCloseTo(
      5496.327334,
      5,
    );
  });

  it("returns FV when the rate is zero", () => {
    expect(presentValueLumpSum(5000, 0, 10, 4)).toBe(5000);
  });

  it("PV and FV are inverses", () => {
    for (const m of [1, 4, 12, 365]) {
      const fv = futureValueLumpSum(1234.56, 0.07, 7.5, m);
      expect(presentValueLumpSum(fv, 0.07, 7.5, m)).toBeCloseTo(1234.56, 8);
    }
  });
});

describe("calculateLumpSum", () => {
  it("solves for FV from years × m", () => {
    const r = calculateLumpSum({ ...baseLump, compounding: 4 });
    expect(r.totalPeriods).toBe(20);
    expect(r.ratePerPeriod).toBeCloseTo(0.02, 12);
    expect(r.futureValue).toBeCloseTo(1485.947396, 5);
    expect(r.totalInterest).toBeCloseTo(485.947396, 5);
    expect(r.discountFactor * r.growthFactor).toBeCloseTo(1, 12);
  });

  it("solves for PV using total periods mode", () => {
    const r = calculateLumpSum({
      ...baseLump,
      solveFor: "pv",
      amount: 10000,
      annualRate: 0.06,
      compounding: 12,
      periodMode: "periods",
      totalPeriods: 120,
    });
    expect(r.presentValue).toBeCloseTo(5496.327334, 5);
    expect(r.futureValue).toBe(10000);
  });

  it("builds a timeline from period 0 to N", () => {
    const r = calculateLumpSum(baseLump);
    expect(r.timeline[0]).toEqual({ period: 0, value: 1000 });
    expect(r.timeline.at(-1)?.value).toBeCloseTo(r.futureValue, 8);
  });

  it("warns (without blocking) on negative periods and rates > 100%", () => {
    const warnings = validateLumpSum({
      ...baseLump,
      years: -2,
      annualRate: 1.5,
    });
    expect(warnings.some((w) => w.includes("negative"))).toBe(true);
    expect(warnings.some((w) => w.includes("100%"))).toBe(true);
    expect(
      calculateLumpSum({ ...baseLump, years: -2, annualRate: 1.5 }).futureValue,
    ).toBeCloseTo(1000 / 2.5 ** 2, 8);
  });
});

describe("annuity factors", () => {
  it("matches textbook PV / FV factors (i = 5%, n = 10)", () => {
    expect(pvAnnuityFactor(0.05, 10)).toBeCloseTo(7.721735, 6);
    expect(fvAnnuityFactor(0.05, 10)).toBeCloseTo(12.577893, 6);
  });

  it("falls back to n when the rate is zero", () => {
    expect(pvAnnuityFactor(0, 12)).toBe(12);
    expect(fvAnnuityFactor(0, 12)).toBe(12);
    expect(presentValueAnnuity(100, 0, 12, "due")).toBe(1200);
    expect(futureValueAnnuity(100, 0, 12, "due")).toBe(1200);
  });
});

describe("ordinary annuity vs annuity due", () => {
  const cases: Array<[number, number, number]> = [
    [1000, 0.05, 10],
    [250, 0.005, 360],
    [5000, 0.12, 3],
  ];

  it.each(cases)(
    "PV due = PV ordinary × (1 + i) — PMT %s, i %s, n %s",
    (pmt, i, n) => {
      const ordinary = presentValueAnnuity(pmt, i, n, "ordinary");
      const due = presentValueAnnuity(pmt, i, n, "due");
      expect(due).toBeCloseTo(ordinary * (1 + i), 8);
    },
  );

  it.each(cases)(
    "FV due = FV ordinary × (1 + i) — PMT %s, i %s, n %s",
    (pmt, i, n) => {
      const ordinary = futureValueAnnuity(pmt, i, n, "ordinary");
      const due = futureValueAnnuity(pmt, i, n, "due");
      expect(due).toBeCloseTo(ordinary * (1 + i), 8);
    },
  );

  it("produces known values for PMT 1,000 at 5% for 10 periods", () => {
    expect(presentValueAnnuity(1000, 0.05, 10)).toBeCloseTo(7721.73, 2);
    expect(futureValueAnnuity(1000, 0.05, 10)).toBeCloseTo(12577.89, 2);
    expect(presentValueAnnuity(1000, 0.05, 10, "due")).toBeCloseTo(8107.82, 2);
    expect(futureValueAnnuity(1000, 0.05, 10, "due")).toBeCloseTo(13206.79, 2);
  });

  it("accumulation schedule ends at the annuity future value", () => {
    for (const type of ["ordinary", "due"] as const) {
      const r = calculateAnnuity({
        type,
        payment: 1000,
        ratePerPeriod: 0.05,
        periods: 10,
      });
      expect(r.schedule).toHaveLength(10);
      expect(r.schedule.at(-1)?.endingBalance).toBeCloseTo(r.futureValue, 8);
      expect(r.totalInterest).toBeCloseTo(r.futureValue - 10000, 8);
    }
  });
});
