/** Shared enums, safe to import from client components (no DB code). */

export const USER_ROLES = ["head_of_ops", "clinical_lead", "implementation_lead", "viewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PARTNER_STAGES = [
  "Contract Signed",
  "EHR/Data Integration",
  "Clinician Credentialing",
  "Staffing & SOP Training",
  "Live & Ramping",
] as const;
export type PartnerStage = (typeof PARTNER_STAGES)[number];

export const SOP_TRACKS = ["onboarding", "operational"] as const;
export type SopTrack = (typeof SOP_TRACKS)[number];
