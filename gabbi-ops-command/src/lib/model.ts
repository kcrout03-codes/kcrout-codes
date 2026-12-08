/**
 * Pure operating-model math shared by the seed (server) and the
 * AI Triage Automation Multiplier slider (client).
 */

/** Fully-loaded annual cost per ops / clinical-support FTE. */
export const LOADED_COST_PER_FTE = 145_000;

/** Share of headcount that is fixed overhead (G&A, eng, leadership) and does not scale with patient volume. */
export const FIXED_HEADCOUNT_SHARE = 0.32;
/** Automation multiplier assumed in the seeded "Automated Care Navigation" plan. */
export const BASELINE_AUTOMATION_MULTIPLIER = 2;

export function automatedHeadcount(manualHeadcount: number, multiplier: number) {
  const fixed = manualHeadcount * FIXED_HEADCOUNT_SHARE;
  const variable = manualHeadcount * (1 - FIXED_HEADCOUNT_SHARE);
  return Math.round(fixed + variable / Math.max(multiplier, 1));
}

/** Gross margin uplift vs. manual ops for a given multiplier (labor is the dominant COGS line). */
export function automatedGrossMargin(manualMargin: number, laborShare: number, multiplier: number) {
  const laborSaved = laborShare * (1 - 1 / Math.max(multiplier, 1));
  return Math.min(0.86, manualMargin + laborSaved);
}

/** Clinical-ops labor as a share of revenue, declining with scale (t = 0..1 across the 16 quarters). */
export function laborCogsShare(quarterIndex: number) {
  const t = (quarterIndex - 1) / 15;
  return 0.3 - 0.04 * t;
}
