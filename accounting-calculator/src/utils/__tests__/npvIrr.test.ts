import { describe, expect, it } from "vitest";
import { calculateNpvIrr, countSignChanges, irr, npv } from "@/utils/npvIrr";

const project = [-1000, 300, 400, 500];

describe("NPV", () => {
  it("is negative when the discount rate exceeds the IRR", () => {
    expect(npv(0.1, project)).toBeCloseTo(-21.036814, 5);
  });

  it("is positive at a lower discount rate", () => {
    expect(npv(0.05, project)).toBeCloseTo(80.444876, 5);
  });

  it("does not discount period 0", () => {
    expect(npv(0.5, [-100])).toBe(-100);
  });

  it("sums undiscounted cash flows at a zero rate", () => {
    expect(npv(0, project)).toBe(200);
  });

  it("returns NaN for rates at or below -100%", () => {
    expect(npv(-1, project)).toBeNaN();
  });
});

describe("IRR", () => {
  it("finds the IRR of a standard project where NPV(IRR) ≈ 0", () => {
    const r = irr(project);
    expect(r.status).toBe("unique");
    expect(r.irr).not.toBeNull();
    expect(r.irr!).toBeCloseTo(0.0889633947, 8);
    expect(npv(r.irr!, project)).toBeCloseTo(0, 6);
  });

  it("solves a classic 5-year project", () => {
    const flows = [-10_000, 3_000, 4_200, 6_800];
    const r = irr(flows);
    expect(npv(r.irr!, flows)).toBeCloseTo(0, 6);
    expect(r.irr!).toBeCloseTo(0.163405, 5);
  });

  it("handles a zero IRR (inflows exactly repay the outflow)", () => {
    const r = irr([-300, 100, 100, 100]);
    expect(r.irr!).toBeCloseTo(0, 9);
  });

  it("finds negative IRRs", () => {
    const flows = [-1000, 200, 200, 200];
    const r = irr(flows);
    expect(r.irr!).toBeLessThan(0);
    expect(npv(r.irr!, flows)).toBeCloseTo(0, 6);
  });

  it("reports no IRR when cash flows never change sign", () => {
    const allPositive = irr([100, 200, 300]);
    expect(allPositive.status).toBe("no-sign-change");
    expect(allPositive.irr).toBeNull();
    const allNegative = irr([-100, -50, 0, -10]);
    expect(allNegative.status).toBe("no-sign-change");
  });

  it("detects multiple IRRs on non-conventional cash flows", () => {
    // -100 + 230/(1+r) - 132/(1+r)^2 = 0 → r = 10% and 20%
    const r = irr([-100, 230, -132]);
    expect(r.status).toBe("multiple");
    expect(r.signChanges).toBe(2);
    expect(r.roots).toHaveLength(2);
    expect(r.roots[0]).toBeCloseTo(0.1, 8);
    expect(r.roots[1]).toBeCloseTo(0.2, 8);
  });

  it("terminates with 'not-found' when sign changes exist but no real root does", () => {
    // NPV = -100 + 150/(1+r) - 100/(1+r)^2 has a negative discriminant
    const start = Date.now();
    const r = irr([-100, 150, -100]);
    expect(r.status).toBe("not-found");
    expect(r.irr).toBeNull();
    expect(Date.now() - start).toBeLessThan(2000);
  });

  it("finds a tangent (double) root via Newton fallback", () => {
    // -(1 - x)^2 with x = 1/(1+r): root at r = 0 touching zero
    const r = irr([-1, 2, -1]);
    expect(r.irr).not.toBeNull();
    expect(r.irr!).toBeCloseTo(0, 3);
  });

  it("rejects a single cash flow", () => {
    expect(irr([-100]).status).toBe("invalid");
  });

  it("counts sign changes ignoring zeros", () => {
    expect(countSignChanges([-100, 0, 50, 0, -10, 20])).toBe(3);
  });
});

describe("calculateNpvIrr", () => {
  it("returns PV breakdown, profitability index and profile", () => {
    const r = calculateNpvIrr({ discountRate: 0.1, cashFlows: project });
    expect(r.presentValues[0]).toBe(-1000);
    expect(r.presentValues[1]).toBeCloseTo(272.727273, 5);
    expect(r.pvInflows - r.pvOutflows).toBeCloseTo(r.npv, 8);
    expect(r.profitabilityIndex!).toBeCloseTo(0.978963, 5);
    expect(r.profile.length).toBeGreaterThan(10);
  });
});
