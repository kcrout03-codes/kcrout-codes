import { describe, expect, it } from "vitest";
import {
  bondPrice,
  calculateBond,
  classifyBond,
  priceBond,
} from "@/utils/bond";
import type { BondInputs } from "@/types/accounting";

const discountBond: BondInputs = {
  faceValue: 100_000,
  couponRate: 0.08,
  marketYield: 0.1,
  years: 5,
  frequency: 2,
  issuePriceOverride: null,
};
const premiumBond: BondInputs = {
  ...discountBond,
  couponRate: 0.1,
  marketYield: 0.08,
};
const parBond: BondInputs = {
  ...discountBond,
  couponRate: 0.09,
  marketYield: 0.09,
};

describe("bond pricing", () => {
  it("prices a discount bond (coupon < yield)", () => {
    const p = priceBond(discountBond);
    expect(p.couponPayment).toBe(4_000);
    expect(p.periods).toBe(10);
    expect(p.ratePerPeriod).toBeCloseTo(0.05, 12);
    expect(p.issuePrice).toBeCloseTo(92_278.265, 2);
    expect(p.classification).toBe("Discount");
    expect(p.premiumOrDiscount).toBeCloseTo(-7_721.735, 2);
  });

  it("prices a premium bond (coupon > yield)", () => {
    const p = priceBond(premiumBond);
    expect(p.issuePrice).toBeCloseTo(108_110.896, 2);
    expect(p.classification).toBe("Premium");
  });

  it("prices a par bond (coupon = yield)", () => {
    const p = priceBond(parBond);
    expect(p.issuePrice).toBeCloseTo(100_000, 6);
    expect(p.classification).toBe("Par");
    expect(classifyBond(100_000, 100_000)).toBe("Par");
  });

  it("uses PMT × N + F when the yield is zero", () => {
    expect(bondPrice(1_000, 25, 0, 10)).toBe(1_250);
  });

  it("solves the implied yield when an issue price override is given", () => {
    const p = priceBond({ ...discountBond, issuePriceOverride: 92_278.265 });
    expect(p.usedOverride).toBe(true);
    expect(p.effectiveRatePerPeriod).toBeCloseTo(0.05, 6);
    expect(p.effectiveAnnualYield).toBeCloseTo(0.1, 6);
  });
});

describe.each([
  ["discount", discountBond],
  ["premium", premiumBond],
  ["par", parBond],
])("%s bond schedules", (_label, inputs) => {
  const r = calculateBond(inputs);
  const F = inputs.faceValue;

  it("both methods pay identical total cash", () => {
    const eiCash = r.effective.reduce((s, x) => s + x.cashPaid, 0);
    const slCash = r.straightLine.reduce((s, x) => s + x.cashPaid, 0);
    expect(eiCash).toBeCloseTo(slCash, 8);
    expect(r.totals.cashPaid).toBeCloseTo(
      F * (inputs.couponRate / inputs.frequency) * 10,
      8,
    );
  });

  it("both methods end exactly at face value", () => {
    expect(r.effective.at(-1)!.endingCarryingValue).toBe(F);
    expect(r.straightLine.at(-1)!.endingCarryingValue).toBe(F);
    expect(r.comparison.at(-1)!.carryingValueSpread).toBeCloseTo(0, 8);
  });

  it("total interest expense = cash paid + discount (or − premium) under both methods", () => {
    const expected = r.totals.cashPaid + (F - r.pricing.issuePrice);
    expect(r.totals.effectiveInterest).toBeCloseTo(expected, 6);
    expect(r.totals.straightLineInterest).toBeCloseTo(expected, 6);
  });

  it("comparison covers periods 0..N with consistent variances", () => {
    expect(r.comparison).toHaveLength(11);
    expect(r.comparison[0].effectiveCarryingValue).toBeCloseTo(
      r.pricing.issuePrice,
      8,
    );
    for (const row of r.comparison.slice(1)) {
      expect(row.carryingValueSpread).toBeCloseTo(
        row.effectiveCarryingValue - row.straightLineCarryingValue,
        10,
      );
      expect(row.interestDifference!).toBeCloseTo(
        row.effectiveInterest! - row.straightLineInterest!,
        10,
      );
    }
  });
});

describe("period-by-period values", () => {
  it("effective interest on a discount bond", () => {
    const r = calculateBond(discountBond);
    const first = r.effective[0];
    expect(first.interestExpense).toBeCloseTo(4_613.913, 2); // 92,278.27 × 5%
    expect(first.amortization).toBeCloseTo(613.913, 2);
    expect(first.endingCarryingValue).toBeCloseTo(92_892.178, 2);
    expect(r.effective[1].interestExpense).toBeCloseTo(4_644.609, 2);
    // Every non-final row: interest = beginning CV × r_eff and amortization = |IE − PMT|
    r.effective.slice(0, -1).forEach((row) => {
      expect(row.interestExpense).toBeCloseTo(
        row.beginningCarryingValue * 0.05,
        8,
      );
      expect(Math.abs(row.amortization)).toBeCloseTo(
        Math.abs(row.interestExpense - 4_000),
        8,
      );
    });
  });

  it("straight-line on a discount bond amortizes equally", () => {
    const r = calculateBond(discountBond);
    const equal = 7_721.735 / 10;
    r.straightLine.forEach((row) => {
      expect(row.amortization).toBeCloseTo(equal, 2);
      expect(row.interestExpense).toBeCloseTo(4_000 + equal, 2);
    });
  });

  it("effective interest on a premium bond reduces the carrying value", () => {
    const r = calculateBond(premiumBond);
    const first = r.effective[0];
    expect(first.interestExpense).toBeCloseTo(4_324.436, 2); // 108,110.90 × 4%
    expect(first.amortization).toBeCloseTo(-675.564, 2);
    expect(first.endingCarryingValue).toBeLessThan(r.pricing.issuePrice);
  });

  it("variance: straight-line front-loads discount amortization vs effective interest", () => {
    const r = calculateBond(discountBond);
    // Discount: SL carrying value runs ahead of EI → spread negative mid-life
    expect(r.comparison[5].carryingValueSpread).toBeLessThan(0);
    expect(r.totals.peakCarryingValueSpread).toBeLessThan(0);
    expect(r.comparison[1].interestDifference!).toBeLessThan(0);
    expect(r.comparison[10].interestDifference!).toBeGreaterThan(0);
  });

  it("par bond has no amortization and zero spread", () => {
    const r = calculateBond(parBond);
    r.effective.forEach((row) => expect(row.amortization).toBeCloseTo(0, 6));
    expect(r.totals.peakCarryingValueSpread).toBeCloseTo(0, 6);
  });
});
