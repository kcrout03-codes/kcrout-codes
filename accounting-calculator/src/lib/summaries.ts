/**
 * Headline results stored in results_json when a scenario is saved. Schedules
 * are not stored — they are recomputed deterministically from inputs.
 */
import type { ModuleInputs, ModuleType } from "../types/accounting";
import { calculateBond } from "../utils/bond";
import { calculateDepreciation } from "../utils/depreciation";
import { calculateLoan } from "../utils/loan";
import { calculateNpvIrr } from "../utils/npvIrr";
import { calculateAnnuity, calculateLumpSum } from "../utils/tvm";

const finite = (n: number) => (Number.isFinite(n) ? n : null);

export function summarizeResults<M extends ModuleType>(
  moduleType: M,
  inputs: ModuleInputs[M],
): Record<string, unknown> {
  switch (moduleType) {
    case "lump-sum": {
      const r = calculateLumpSum(inputs as ModuleInputs["lump-sum"]);
      return {
        presentValue: finite(r.presentValue),
        futureValue: finite(r.futureValue),
        totalPeriods: finite(r.totalPeriods),
        growthFactor: finite(r.growthFactor),
      };
    }
    case "annuity": {
      const r = calculateAnnuity(inputs as ModuleInputs["annuity"]);
      return {
        presentValue: finite(r.presentValue),
        futureValue: finite(r.futureValue),
        totalInterest: finite(r.totalInterest),
      };
    }
    case "loan": {
      const r = calculateLoan(inputs as ModuleInputs["loan"]);
      return {
        periodicPayment: finite(r.periodicPayment),
        numberOfPayments: r.numberOfPayments,
        totalInterest: finite(r.totalInterest),
        totalPaid: finite(r.totalPaid),
      };
    }
    case "depreciation": {
      const r = calculateDepreciation(inputs as ModuleInputs["depreciation"]);
      return {
        method: r.method,
        basis: r.basis,
        totalDepreciation: finite(r.totalDepreciation),
        firstYearDepreciation: finite(r.schedule[0]?.depreciation ?? NaN),
        years: r.schedule.length,
      };
    }
    case "npv-irr": {
      const r = calculateNpvIrr(inputs as ModuleInputs["npv-irr"]);
      return { npv: finite(r.npv), irr: r.irr.irr, irrStatus: r.irr.status };
    }
    case "bond": {
      const r = calculateBond(inputs as ModuleInputs["bond"]);
      return {
        issuePrice: finite(r.pricing.issuePrice),
        classification: r.pricing.classification,
        premiumOrDiscount: finite(r.pricing.premiumOrDiscount),
        totalInterestExpense: finite(r.totals.effectiveInterest),
        peakCarryingValueSpread: finite(r.totals.peakCarryingValueSpread),
      };
    }
    default:
      return {};
  }
}
