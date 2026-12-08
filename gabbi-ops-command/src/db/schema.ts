import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { PartnerStage, SopTrack, UserRole } from "../lib/constants";

export { PARTNER_STAGES, SOP_TRACKS, USER_ROLES } from "../lib/constants";
export type { PartnerStage, SopTrack, UserRole } from "../lib/constants";

/* -------------------------------------------------------------------------- */
/*  Identity                                                                  */
/* -------------------------------------------------------------------------- */


export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").$type<UserRole>().notNull(),
  organization: text("organization").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/* -------------------------------------------------------------------------- */
/*  Partner go-live pipeline                                                  */
/* -------------------------------------------------------------------------- */


export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  partnerType: text("partner_type").notNull(),
  state: text("state").notNull(),
  stage: text("stage").$type<PartnerStage>().notNull(),
  coveredLives: integer("covered_lives").notNull(),
  contractArr: integer("contract_arr").notNull(),
  ehrSystem: text("ehr_system").notNull(),
  executiveSponsor: text("executive_sponsor").notNull(),
  owner: text("owner").notNull(),
  isStalled: boolean("is_stalled").notNull().default(false),
  bottleneckNote: text("bottleneck_note"),
  targetGoLive: date("target_go_live").notNull(),
  stageEnteredAt: timestamp("stage_entered_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* -------------------------------------------------------------------------- */
/*  Multi-state MSO / PC                                                      */
/* -------------------------------------------------------------------------- */

export const stateCompliance = pgTable("state_compliance", {
  id: serial("id").primaryKey(),
  stateCode: text("state_code").notNull().unique(),
  stateName: text("state_name").notNull(),
  pcEntityStatus: text("pc_entity_status").notNull(), // Formed | In Formation | Not Started
  msoAgreementStatus: text("mso_agreement_status").notNull(), // Executed | In Negotiation | Not Started
  payerCredentialingStatus: text("payer_credentialing_status").notNull(), // Complete | In Progress | Not Started
  payersCredentialed: integer("payers_credentialed").notNull(),
  payersTargeted: integer("payers_targeted").notNull(),
  licensedSpecialists: integer("licensed_specialists").notNull(),
  launchReadiness: text("launch_readiness").notNull(), // Live | Ready | In Progress | Blocked
  cpomRisk: text("cpom_risk").notNull(), // Low | Moderate | High (corporate practice of medicine)
  notes: text("notes"),
});

export const specialists = pgTable("specialists", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  credential: text("credential").notNull(),
  specialty: text("specialty").notNull(),
  licensedStates: jsonb("licensed_states").$type<string[]>().notNull(),
  activeCaseload: integer("active_caseload").notNull(),
  maxCapacity: integer("max_capacity").notNull(),
  status: text("status").notNull(), // Active | Onboarding | Leave
});

/* -------------------------------------------------------------------------- */
/*  Finance / scale                                                           */
/* -------------------------------------------------------------------------- */

export const financialMetrics = pgTable("financial_metrics", {
  id: serial("id").primaryKey(),
  quarterIndex: integer("quarter_index").notNull().unique(),
  quarterLabel: text("quarter_label").notNull(),
  isActual: boolean("is_actual").notNull().default(false),
  arr: integer("arr").notNull(),
  coveredLives: integer("covered_lives").notNull(),
  patientsNavigated: integer("patients_navigated").notNull(),
  manualHeadcount: integer("manual_headcount").notNull(),
  automatedHeadcount: integer("automated_headcount").notNull(),
  grossMarginManual: real("gross_margin_manual").notNull(),
  grossMarginAutomated: real("gross_margin_automated").notNull(),
  daysInAr: real("days_in_ar").notNull(),
  denialRate: real("denial_rate").notNull(),
  cleanClaimRate: real("clean_claim_rate").notNull(),
  cac: integer("cac").notNull(),
});

export const okrs = pgTable("okrs", {
  id: serial("id").primaryKey(),
  quarterLabel: text("quarter_label").notNull(),
  objective: text("objective").notNull(),
  keyResult: text("key_result").notNull(),
  owner: text("owner").notNull(),
  progress: integer("progress").notNull(), // 0-100
  status: text("status").notNull(), // On Track | At Risk | Blocked
});

/* -------------------------------------------------------------------------- */
/*  Automation, vendors & HIPAA                                               */
/* -------------------------------------------------------------------------- */

export const automationWorkflows = pgTable("automation_workflows", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  function: text("function").notNull(),
  monthlyHoursSaved: integer("monthly_hours_saved").notNull(),
  fteEquivalent: real("fte_equivalent").notNull(),
  automationRate: real("automation_rate").notNull(),
  status: text("status").notNull(), // Live | Pilot | Planned
});

export const vendorsCompliance = pgTable("vendors_compliance", {
  id: serial("id").primaryKey(),
  vendorName: text("vendor_name").notNull(),
  category: text("category").notNull(),
  phiAccess: boolean("phi_access").notNull(),
  baaStatus: text("baa_status").notNull(), // Executed | Pending | Expired | Not Required
  soc2Status: text("soc2_status").notNull(), // Type II Current | Type II Expired | Type I Only | In Review
  riskTier: text("risk_tier").notNull(), // Low | Medium | High
  msaRenewalDate: date("msa_renewal_date").notNull(),
  annualSpend: integer("annual_spend").notNull(),
  rebatePct: real("rebate_pct").notNull(),
  rebateTerms: text("rebate_terms"),
  owner: text("owner").notNull(),
});

export const escalationEvents = pgTable("escalation_events", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(), // Adverse Event | Near Miss | Grievance | Privacy Incident | SLA Breach
  severity: text("severity").notNull(), // Low | Moderate | High | Critical
  summary: text("summary").notNull(),
  relatedSop: text("related_sop"),
  owner: text("owner").notNull(),
  status: text("status").notNull(), // Open | Investigating | Resolved
  reportedAt: timestamp("reported_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

/* -------------------------------------------------------------------------- */
/*  SOP engine                                                                */
/* -------------------------------------------------------------------------- */


export const sopPlaybooks = pgTable("sop_playbooks", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  track: text("track").$type<SopTrack>().notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  ownerRole: text("owner_role").$type<UserRole>().notNull(),
  slaLabel: text("sla_label").notNull(),
  slaHours: integer("sla_hours").notNull(),
  gateType: text("gate_type").notNull(), // Hard Gate | SLA | Recurring
  steps: jsonb("steps").$type<string[]>().notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const sopRuns = pgTable("sop_runs", {
  id: serial("id").primaryKey(),
  playbookId: integer("playbook_id")
    .notNull()
    .references(() => sopPlaybooks.id, { onDelete: "cascade" }),
  subjectLabel: text("subject_label").notNull(),
  initiatedByName: text("initiated_by_name").notNull(),
  initiatedByUserId: integer("initiated_by_user_id"),
  status: text("status").notNull().default("active"), // active | completed
  stepState: jsonb("step_state").$type<boolean[]>().notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export type User = typeof users.$inferSelect;
export type Partner = typeof partners.$inferSelect;
export type StateCompliance = typeof stateCompliance.$inferSelect;
export type Specialist = typeof specialists.$inferSelect;
export type FinancialMetric = typeof financialMetrics.$inferSelect;
export type Okr = typeof okrs.$inferSelect;
export type AutomationWorkflow = typeof automationWorkflows.$inferSelect;
export type VendorCompliance = typeof vendorsCompliance.$inferSelect;
export type EscalationEvent = typeof escalationEvents.$inferSelect;
export type SopPlaybook = typeof sopPlaybooks.$inferSelect;
export type SopRun = typeof sopRuns.$inferSelect;
