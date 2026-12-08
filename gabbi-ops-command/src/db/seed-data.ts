import type { PartnerStage, SopTrack, UserRole } from "./schema";
import {
  automatedGrossMargin,
  automatedHeadcount,
  BASELINE_AUTOMATION_MULTIPLIER,
  FIXED_HEADCOUNT_SHARE,
  laborCogsShare,
} from "../lib/model";

/* All organizations, people and vendors below are fictional demo data. */

const DAY = 24 * 60 * 60 * 1000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
export const daysFromNow = (n: number) => new Date(Date.now() + n * DAY);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/* -------------------------------------------------------------------------- */
/*  Partners                                                                  */
/* -------------------------------------------------------------------------- */

export interface PartnerSeed {
  name: string;
  partnerType: string;
  state: string;
  stage: PartnerStage;
  coveredLives: number;
  contractArr: number;
  ehrSystem: string;
  executiveSponsor: string;
  owner: string;
  isStalled: boolean;
  bottleneckNote: string | null;
  targetGoLive: string;
  stageEnteredAt: Date;
}

export function partnerSeed(): PartnerSeed[] {
  return [
    {
      name: "Lakeshore Women's Health Network",
      partnerType: "Health System",
      state: "IL",
      stage: "Live & Ramping",
      coveredLives: 412000,
      contractArr: 2850000,
      ehrSystem: "Epic",
      executiveSponsor: "CMO, Women's Service Line",
      owner: "Implementation — Team A",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysAgo(120)),
      stageEnteredAt: daysAgo(118),
    },
    {
      name: "Cascadia Regional Health",
      partnerType: "Health System",
      state: "WA",
      stage: "Live & Ramping",
      coveredLives: 286000,
      contractArr: 1920000,
      ehrSystem: "Epic",
      executiveSponsor: "VP, Population Health",
      owner: "Implementation — Team B",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysAgo(46)),
      stageEnteredAt: daysAgo(44),
    },
    {
      name: "Sun Valley OB/GYN Partners",
      partnerType: "OB/GYN Group",
      state: "AZ",
      stage: "Staffing & SOP Training",
      coveredLives: 94000,
      contractArr: 640000,
      ehrSystem: "athenahealth",
      executiveSponsor: "Managing Partner",
      owner: "Implementation — Team A",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysFromNow(21)),
      stageEnteredAt: daysAgo(9),
    },
    {
      name: "Piedmont Atlantic Health System",
      partnerType: "Health System",
      state: "GA",
      stage: "Clinician Credentialing",
      coveredLives: 338000,
      contractArr: 2310000,
      ehrSystem: "Oracle Health (Cerner)",
      executiveSponsor: "SVP, Ambulatory Operations",
      owner: "Implementation — Team B",
      isStalled: true,
      bottleneckNote:
        "Commercial payer credentialing stuck for 3 breast specialists — BCBS GA application returned for lapsed CAQH attestation. 41 days in stage vs. 21-day SLA. Escalated to Credentialing Manager; re-attestation submitted, awaiting payer committee date.",
      targetGoLive: isoDate(daysFromNow(14)),
      stageEnteredAt: daysAgo(41),
    },
    {
      name: "Hudson Valley Women's Care",
      partnerType: "OB/GYN Network",
      state: "NY",
      stage: "EHR/Data Integration",
      coveredLives: 156000,
      contractArr: 1080000,
      ehrSystem: "Epic",
      executiveSponsor: "Chief Digital Officer",
      owner: "Implementation — Team C",
      isStalled: true,
      bottleneckNote:
        "HL7 ORU feed for BI-RADS imaging results blocked on partner IT security review; FHIR sandbox credentials not yet issued. 36 days in stage. Needs exec-to-exec escalation and a signed interface spec by Friday.",
      targetGoLive: isoDate(daysFromNow(45)),
      stageEnteredAt: daysAgo(36),
    },
    {
      name: "Gulf Coast Medical Alliance",
      partnerType: "Health System",
      state: "TX",
      stage: "EHR/Data Integration",
      coveredLives: 521000,
      contractArr: 3400000,
      ehrSystem: "Epic",
      executiveSponsor: "COO",
      owner: "Implementation — Team A",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysFromNow(62)),
      stageEnteredAt: daysAgo(12),
    },
    {
      name: "Rocky Mountain OB/GYN Collective",
      partnerType: "OB/GYN Group",
      state: "CO",
      stage: "Contract Signed",
      coveredLives: 72000,
      contractArr: 480000,
      ehrSystem: "eClinicalWorks",
      executiveSponsor: "Medical Director",
      owner: "Implementation — Team C",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysFromNow(95)),
      stageEnteredAt: daysAgo(5),
    },
    {
      name: "Keystone Integrated Health",
      partnerType: "Health System",
      state: "PA",
      stage: "Contract Signed",
      coveredLives: 244000,
      contractArr: 1650000,
      ehrSystem: "Epic",
      executiveSponsor: "VP, Women's & Children's",
      owner: "Implementation — Team B",
      isStalled: false,
      bottleneckNote: null,
      targetGoLive: isoDate(daysFromNow(110)),
      stageEnteredAt: daysAgo(3),
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*  States & specialists                                                      */
/* -------------------------------------------------------------------------- */

export const stateSeed = [
  { stateCode: "IL", stateName: "Illinois", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "Complete", payersCredentialed: 5, payersTargeted: 5, licensedSpecialists: 6, launchReadiness: "Live", cpomRisk: "Moderate", notes: "Anchor market — Lakeshore live." },
  { stateCode: "WA", stateName: "Washington", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "Complete", payersCredentialed: 4, payersTargeted: 4, licensedSpecialists: 4, launchReadiness: "Live", cpomRisk: "Moderate", notes: "Cascadia ramping." },
  { stateCode: "AZ", stateName: "Arizona", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "In Progress", payersCredentialed: 3, payersTargeted: 4, licensedSpecialists: 3, launchReadiness: "Ready", cpomRisk: "Low", notes: "Final payer (UHC) effective date pending." },
  { stateCode: "GA", stateName: "Georgia", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "In Progress", payersCredentialed: 2, payersTargeted: 5, licensedSpecialists: 3, launchReadiness: "Blocked", cpomRisk: "Low", notes: "BCBS GA credentialing returned — CAQH re-attestation." },
  { stateCode: "NY", stateName: "New York", pcEntityStatus: "Formed", msoAgreementStatus: "In Negotiation", payerCredentialingStatus: "In Progress", payersCredentialed: 1, payersTargeted: 6, licensedSpecialists: 2, launchReadiness: "In Progress", cpomRisk: "High", notes: "Strict CPOM — MSO fee structure under outside-counsel review." },
  { stateCode: "TX", stateName: "Texas", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "In Progress", payersCredentialed: 2, payersTargeted: 5, licensedSpecialists: 3, launchReadiness: "In Progress", cpomRisk: "High", notes: "Gulf Coast integration in flight; TMB telehealth rules reviewed." },
  { stateCode: "CO", stateName: "Colorado", pcEntityStatus: "In Formation", msoAgreementStatus: "In Negotiation", payerCredentialingStatus: "Not Started", payersCredentialed: 0, payersTargeted: 4, licensedSpecialists: 1, launchReadiness: "In Progress", cpomRisk: "Moderate", notes: "PC articles filed; awaiting SOS acceptance." },
  { stateCode: "PA", stateName: "Pennsylvania", pcEntityStatus: "In Formation", msoAgreementStatus: "Not Started", payerCredentialingStatus: "Not Started", payersCredentialed: 0, payersTargeted: 5, licensedSpecialists: 1, launchReadiness: "In Progress", cpomRisk: "Low", notes: "Keystone signed — PC formation kicked off." },
  { stateCode: "CA", stateName: "California", pcEntityStatus: "Formed", msoAgreementStatus: "Executed", payerCredentialingStatus: "In Progress", payersCredentialed: 3, payersTargeted: 6, licensedSpecialists: 4, launchReadiness: "Ready", cpomRisk: "High", notes: "Medical Board CPOM compliant structure confirmed." },
  { stateCode: "FL", stateName: "Florida", pcEntityStatus: "Not Started", msoAgreementStatus: "Not Started", payerCredentialingStatus: "Not Started", payersCredentialed: 0, payersTargeted: 5, licensedSpecialists: 1, launchReadiness: "Blocked", cpomRisk: "Low", notes: "FY27 expansion — no partner signed." },
  { stateCode: "NC", stateName: "North Carolina", pcEntityStatus: "Not Started", msoAgreementStatus: "Not Started", payerCredentialingStatus: "Not Started", payersCredentialed: 0, payersTargeted: 4, licensedSpecialists: 0, launchReadiness: "Blocked", cpomRisk: "Moderate", notes: "Pipeline only." },
  { stateCode: "MA", stateName: "Massachusetts", pcEntityStatus: "In Formation", msoAgreementStatus: "In Negotiation", payerCredentialingStatus: "Not Started", payersCredentialed: 0, payersTargeted: 4, licensedSpecialists: 2, launchReadiness: "In Progress", cpomRisk: "Moderate", notes: "Two specialists licensed via IMLC." },
];

export const specialistSeed = [
  { fullName: "Dr. Amara Okafor", credential: "MD", specialty: "Breast Surgical Oncology", licensedStates: ["IL", "WA", "AZ", "CA", "NY"], activeCaseload: 168, maxCapacity: 180, status: "Active" },
  { fullName: "Dr. Lena Whitfield", credential: "MD", specialty: "Breast Imaging / Radiology", licensedStates: ["IL", "GA", "TX", "CO", "MA"], activeCaseload: 142, maxCapacity: 200, status: "Active" },
  { fullName: "Priya Raman", credential: "NP-C", specialty: "High-Risk Breast Clinic", licensedStates: ["IL", "WA", "AZ"], activeCaseload: 231, maxCapacity: 240, status: "Active" },
  { fullName: "Marisol Vega", credential: "MS, CGC", specialty: "Cancer Genetic Counseling", licensedStates: ["TX", "AZ", "CA", "GA", "PA"], activeCaseload: 118, maxCapacity: 150, status: "Active" },
  { fullName: "Dr. Hannah Brooks", credential: "MD", specialty: "Medical Oncology (Breast)", licensedStates: ["NY", "MA", "PA"], activeCaseload: 64, maxCapacity: 160, status: "Onboarding" },
  { fullName: "Joanne Pierce", credential: "DNP, AOCNP", specialty: "Oncology Nurse Navigation", licensedStates: ["IL", "WA", "GA", "TX", "CA", "AZ"], activeCaseload: 262, maxCapacity: 260, status: "Active" },
  { fullName: "Dr. Samuel Achebe", credential: "MD", specialty: "Breast Imaging / Radiology", licensedStates: ["CA", "WA", "CO", "TX"], activeCaseload: 155, maxCapacity: 200, status: "Active" },
  { fullName: "Keiko Tanaka", credential: "NP-C", specialty: "High-Risk Breast Clinic", licensedStates: ["GA", "NY", "FL", "MA"], activeCaseload: 88, maxCapacity: 220, status: "Onboarding" },
  { fullName: "Rachel Lindqvist", credential: "MS, CGC", specialty: "Cancer Genetic Counseling", licensedStates: ["IL", "CA", "WA", "NY"], activeCaseload: 139, maxCapacity: 150, status: "Active" },
  { fullName: "Dr. Grace Mendoza", credential: "MD", specialty: "OB/GYN — Breast Health", licensedStates: ["TX", "AZ", "CO"], activeCaseload: 0, maxCapacity: 140, status: "Leave" },
];

/* -------------------------------------------------------------------------- */
/*  Financial trajectory (Q1 2026 → Q4 2029)                                  */
/* -------------------------------------------------------------------------- */

const ARR_PATH_M = [6.0, 8.2, 10.8, 13.9, 17.5, 21.6, 26.2, 31.5, 37.4, 43.9, 51.0, 58.6, 66.8, 76.5, 87.6, 100.2];

export function financialSeed() {
  return ARR_PATH_M.map((arrM, i) => {
    const t = i / 15;
    const year = 2026 + Math.floor(i / 4);
    const q = (i % 4) + 1;
    const patients = Math.round(9000 + 141000 * Math.pow(t, 1.25));
    // Manual ops: one navigator / coordinator per ~420 patients per quarter + fixed overhead.
    const manual = Math.round(patients / 420 / (1 - FIXED_HEADCOUNT_SHARE) + 12);
    const gmManual = 0.47 + 0.07 * t;
    return {
      quarterIndex: i + 1,
      quarterLabel: `Q${q} '${String(year).slice(2)}`,
      isActual: i < 4,
      arr: Math.round(arrM * 1_000_000),
      coveredLives: Math.round(arrM * 1_000_000 / 6.9),
      patientsNavigated: patients,
      manualHeadcount: manual,
      automatedHeadcount: automatedHeadcount(manual, BASELINE_AUTOMATION_MULTIPLIER),
      grossMarginManual: Number(gmManual.toFixed(4)),
      grossMarginAutomated: Number(automatedGrossMargin(gmManual, laborCogsShare(i + 1), BASELINE_AUTOMATION_MULTIPLIER).toFixed(4)),
      daysInAr: Number((58 - 24 * Math.pow(t, 0.8)).toFixed(1)),
      denialRate: Number((0.118 - 0.075 * Math.pow(t, 0.7)).toFixed(4)),
      cleanClaimRate: Number((0.862 + 0.108 * Math.pow(t, 0.7)).toFixed(4)),
      cac: Math.round(212000 - 78000 * t),
    };
  });
}

export const okrSeed = [
  { quarterLabel: "Q4 '26", objective: "Reach $14M ARR run-rate", keyResult: "Take Gulf Coast + Hudson Valley through integration; 2 net-new signed health systems", owner: "CEO / Head of Ops", progress: 82, status: "On Track" },
  { quarterLabel: "Q4 '26", objective: "Make RCM boringly predictable", keyResult: "Commercial clean-claim rate ≥ 92% and Days in A/R ≤ 45", owner: "Head of Revenue Cycle", progress: 64, status: "At Risk" },
  { quarterLabel: "Q4 '26", objective: "De-risk multi-state footprint", keyResult: "PC + MSO executed in CO and PA; NY MSO fee model cleared by counsel", owner: "General Counsel", progress: 48, status: "At Risk" },
  { quarterLabel: "Q4 '26", objective: "Scale specialists without burning them out", keyResult: "Specialist utilization between 75–90%; zero clinicians > 100% for 2+ weeks", owner: "Clinical Lead", progress: 71, status: "On Track" },
  { quarterLabel: "Q4 '26", objective: "AI triage carries the front door", keyResult: "≥ 60% of risk assessments auto-triaged with < 2% clinician override", owner: "Head of Ops / Data Science", progress: 77, status: "On Track" },
  { quarterLabel: "Q4 '26", objective: "Audit-ready compliance posture", keyResult: "100% PHI vendors with executed BAA + current SOC 2 Type II", owner: "Compliance Officer", progress: 38, status: "Blocked" },
];

/* -------------------------------------------------------------------------- */
/*  Automation, vendors, escalations                                          */
/* -------------------------------------------------------------------------- */

export const automationSeed = [
  { name: "AI Breast Cancer Risk Triage (Tyrer-Cuzick + density)", function: "Clinical Intake", monthlyHoursSaved: 1420, fteEquivalent: 8.9, automationRate: 0.64, status: "Live" },
  { name: "Insurance Eligibility & Benefits Auto-Verification", function: "Revenue Cycle", monthlyHoursSaved: 610, fteEquivalent: 3.8, automationRate: 0.82, status: "Live" },
  { name: "Prior Authorization Packet Assembly", function: "Revenue Cycle", monthlyHoursSaved: 380, fteEquivalent: 2.4, automationRate: 0.47, status: "Pilot" },
  { name: "Claim Scrubbing — ICD-10/CPT Consistency Rules", function: "Revenue Cycle", monthlyHoursSaved: 295, fteEquivalent: 1.8, automationRate: 0.71, status: "Live" },
  { name: "BI-RADS Result Routing & Follow-up Nudges", function: "Care Navigation", monthlyHoursSaved: 540, fteEquivalent: 3.4, automationRate: 0.58, status: "Live" },
  { name: "Ambient Visit Documentation (draft notes)", function: "Clinical Documentation", monthlyHoursSaved: 460, fteEquivalent: 2.9, automationRate: 0.35, status: "Pilot" },
  { name: "Credentialing Primary-Source Verification Bot", function: "Credentialing", monthlyHoursSaved: 120, fteEquivalent: 0.8, automationRate: 0.4, status: "Planned" },
];

export function vendorSeed() {
  return [
    { vendorName: "Nimbus Cloud Platform", category: "Cloud Infrastructure (IaaS)", phiAccess: true, baaStatus: "Executed", soc2Status: "Type II Current", riskTier: "High", msaRenewalDate: isoDate(daysFromNow(212)), annualSpend: 684000, rebatePct: 0.08, rebateTerms: "8% committed-use discount above $600K/yr", owner: "VP Engineering" },
    { vendorName: "Clearwave Claims Clearinghouse", category: "RCM Clearinghouse", phiAccess: true, baaStatus: "Executed", soc2Status: "Type II Current", riskTier: "High", msaRenewalDate: isoDate(daysFromNow(38)), annualSpend: 212000, rebatePct: 0.05, rebateTerms: "5% volume rebate > 250K claims/yr", owner: "Head of Revenue Cycle" },
    { vendorName: "VeriCred CVO", category: "Credentialing Verification", phiAccess: false, baaStatus: "Not Required", soc2Status: "Type II Current", riskTier: "Medium", msaRenewalDate: isoDate(daysFromNow(141)), annualSpend: 96000, rebatePct: 0.03, rebateTerms: "3% rebate at > 150 files/yr", owner: "Credentialing Manager" },
    { vendorName: "SignalVoice Telehealth", category: "Video / Telehealth", phiAccess: true, baaStatus: "Pending", soc2Status: "In Review", riskTier: "High", msaRenewalDate: isoDate(daysFromNow(19)), annualSpend: 148000, rebatePct: 0.0, rebateTerms: null, owner: "Clinical Lead" },
    { vendorName: "Ledgerline RCM Analytics", category: "Revenue Analytics", phiAccess: true, baaStatus: "Executed", soc2Status: "Type II Expired", riskTier: "Medium", msaRenewalDate: isoDate(daysFromNow(74)), annualSpend: 88000, rebatePct: 0.04, rebateTerms: "4% on multi-year renewal", owner: "Head of Revenue Cycle" },
    { vendorName: "Atlas Identity SSO", category: "Identity & Access (SSO/MFA)", phiAccess: false, baaStatus: "Not Required", soc2Status: "Type II Current", riskTier: "Medium", msaRenewalDate: isoDate(daysFromNow(260)), annualSpend: 54000, rebatePct: 0.0, rebateTerms: null, owner: "IT / Security" },
    { vendorName: "Northbeam Secure Fax", category: "Clinical Communications", phiAccess: true, baaStatus: "Expired", soc2Status: "Type I Only", riskTier: "High", msaRenewalDate: isoDate(daysAgo(6)), annualSpend: 18000, rebatePct: 0.0, rebateTerms: null, owner: "Compliance Officer" },
    { vendorName: "Lumen Imaging AI", category: "AI Imaging Decision Support", phiAccess: true, baaStatus: "Executed", soc2Status: "Type II Current", riskTier: "High", msaRenewalDate: isoDate(daysFromNow(305)), annualSpend: 336000, rebatePct: 0.1, rebateTerms: "10% tiered rebate above 400K studies/yr", owner: "Clinical Lead" },
    { vendorName: "PhishGuard Academy", category: "Security Awareness Training", phiAccess: false, baaStatus: "Not Required", soc2Status: "Type II Current", riskTier: "Low", msaRenewalDate: isoDate(daysFromNow(97)), annualSpend: 22000, rebatePct: 0.0, rebateTerms: null, owner: "Compliance Officer" },
  ];
}

export function escalationSeed() {
  return [
    { eventType: "Near Miss", severity: "High", summary: "BI-RADS 4 result for Hudson Valley patient not routed to navigator for 6 days (manual fax fallback). Caught on daily reconciliation; biopsy scheduled.", relatedSop: "SOP-15", owner: "Clinical Lead", status: "Investigating", reportedAt: daysAgo(3), resolvedAt: null },
    { eventType: "Privacy Incident", severity: "Moderate", summary: "Expired BAA with secure fax vendor while PHI still transmitting. Traffic paused; breach risk assessment (4-factor) in progress.", relatedSop: "SOP-08", owner: "Compliance Officer", status: "Open", reportedAt: daysAgo(2), resolvedAt: null },
    { eventType: "SLA Breach", severity: "Moderate", summary: "Piedmont Atlantic credentialing stage exceeded 21-day SLA (41 days).", relatedSop: "SOP-01", owner: "Credentialing Manager", status: "Open", reportedAt: daysAgo(20), resolvedAt: null },
    { eventType: "Grievance", severity: "Low", summary: "Patient complaint: surprise balance bill after genetic counseling visit (out-of-network lab).", relatedSop: "SOP-18", owner: "Patient Financial Services", status: "Investigating", reportedAt: daysAgo(5), resolvedAt: null },
    { eventType: "Adverse Event", severity: "Critical", summary: "Patient reported new palpable mass + skin changes during async intake; AI triage flagged red; warm handoff to ED completed in 14 min.", relatedSop: "SOP-12", owner: "Clinical Lead", status: "Resolved", reportedAt: daysAgo(11), resolvedAt: daysAgo(10) },
    { eventType: "Near Miss", severity: "Moderate", summary: "Video dropped mid-consult (genetic counseling); encrypted phone fallback used within 2 min per contingency SOP.", relatedSop: "SOP-13", owner: "Clinical Lead", status: "Resolved", reportedAt: daysAgo(17), resolvedAt: daysAgo(16) },
  ];
}

/* -------------------------------------------------------------------------- */
/*  SOP playbooks                                                             */
/* -------------------------------------------------------------------------- */

export const SOP_CATEGORIES: { name: string; track: SopTrack }[] = [
  { name: "Employee & Clinical Staff Onboarding", track: "onboarding" },
  { name: "Client, Partner & Patient Onboarding", track: "onboarding" },
  { name: "Compliance, Legal & Risk Management", track: "operational" },
  { name: "Clinical Operations & Quality Assurance", track: "operational" },
  { name: "Revenue Cycle Management (RCM) & Finance", track: "operational" },
  { name: "Customer Support & Account Management", track: "operational" },
];

interface SopSeed {
  title: string;
  category: string;
  description: string;
  ownerRole: UserRole;
  slaLabel: string;
  slaHours: number;
  gateType: "Hard Gate" | "SLA" | "Recurring";
  steps: string[];
}

const SOPS: SopSeed[] = [
  // Employee & Clinical Staff Onboarding
  {
    title: "Credentialing & Licensing Verification",
    category: "Employee & Clinical Staff Onboarding",
    description: "Verify active state medical/nursing licenses, DEA registrations, NPI numbers, and board certifications via primary sources before a clinician sees patients.",
    ownerRole: "clinical_lead",
    slaLabel: "Hard gate — before first patient encounter (≤ 21 days)",
    slaHours: 21 * 24,
    gateType: "Hard Gate",
    steps: [
      "Collect CV, attestation, and CAQH ProView profile",
      "Primary-source verify state license(s) for every practice state",
      "Verify DEA registration and NPI via NPPES",
      "Verify board certification (ABMS / ANCC / ABGC)",
      "Run OIG LEIE, SAM.gov, and NPDB queries",
      "Credentialing committee approval recorded",
      "Payer enrollment submitted; clinician cleared in scheduling system",
    ],
  },
  {
    title: "HIPAA & Security Compliance Training",
    category: "Employee & Clinical Staff Onboarding",
    description: "Complete privacy, security awareness, and phishing prevention training prior to any system access.",
    ownerRole: "head_of_ops",
    slaLabel: "Hard gate — before system access (≤ 3 days)",
    slaHours: 72,
    gateType: "Hard Gate",
    steps: [
      "Assign HIPAA Privacy & Security Rule module",
      "Assign security awareness + phishing simulation module",
      "Employee signs confidentiality and acceptable-use attestation",
      "Score ≥ 85% on knowledge assessment",
      "Upload completion certificate to HRIS",
      "Notify IT that access provisioning may proceed",
    ],
  },
  {
    title: "Role-Based Access Control (RBAC) Provisioning",
    category: "Employee & Clinical Staff Onboarding",
    description: "Standardized IT ticketing and least-privilege access for EHR, cloud, and internal tools.",
    ownerRole: "head_of_ops",
    slaLabel: "SLA — provisioned within 1 business day of training sign-off",
    slaHours: 24,
    gateType: "SLA",
    steps: [
      "Hiring manager opens access ticket with role template",
      "Confirm HIPAA training gate is complete",
      "Provision SSO + MFA enrollment",
      "Grant least-privilege EHR role and care-navigation console access",
      "Grant cloud / internal tool access per role matrix (no standing admin)",
      "Security reviews and approves elevated permissions",
      "Log access grant in quarterly access-review register",
    ],
  },
  {
    title: "Clinical Shadowing & Chart Auditing",
    category: "Employee & Clinical Staff Onboarding",
    description: "30-60-90 day milestones, peer shadowing, and review of the first 10–20 patient encounters for documentation quality and protocol adherence.",
    ownerRole: "clinical_lead",
    slaLabel: "Recurring — 30/60/90-day milestones",
    slaHours: 90 * 24,
    gateType: "Recurring",
    steps: [
      "Assign peer preceptor and 30-60-90 plan",
      "Shadow ≥ 5 live encounters with preceptor",
      "Reverse-shadow ≥ 5 encounters (preceptor observes)",
      "Audit first 10–20 charts for documentation and protocol adherence",
      "30-day check-in: feedback and remediation plan",
      "60-day check-in: independent panel approval",
      "90-day sign-off by Clinical Lead",
    ],
  },
  // Client, Partner & Patient Onboarding
  {
    title: "B2B Enterprise / Payer Implementation",
    category: "Client, Partner & Patient Onboarding",
    description: "Contract execution, BAA signing, HL7/FHIR API integration, and UAT for health system, employer, and payer partners.",
    ownerRole: "implementation_lead",
    slaLabel: "SLA — contract to go-live ≤ 90 days",
    slaHours: 90 * 24,
    gateType: "SLA",
    steps: [
      "MSA / order form executed",
      "BAA executed and filed",
      "Kickoff: success metrics, sponsors, and RACI agreed",
      "HL7 / FHIR interface spec signed (ADT, ORU, scheduling)",
      "Sandbox integration built and data mapping validated",
      "UAT with partner clinical + IT teams signed off",
      "Clinician credentialing and payer enrollment confirmed for partner states",
      "Go-live readiness review and hypercare plan",
    ],
  },
  {
    title: "Patient Intake & Informed Consent",
    category: "Client, Partner & Patient Onboarding",
    description: "Identity verification, digital consents for telehealth, financial responsibility, and HIPAA Notice of Privacy Practices, plus baseline health intake.",
    ownerRole: "clinical_lead",
    slaLabel: "Hard gate — before first clinical interaction",
    slaHours: 48,
    gateType: "Hard Gate",
    steps: [
      "Verify patient identity (ID + date of birth match)",
      "Capture telehealth informed consent",
      "Capture financial responsibility acknowledgement",
      "Acknowledge HIPAA Notice of Privacy Practices",
      "Complete baseline health and family-history intake",
      "Run AI breast cancer risk assessment and route by risk tier",
    ],
  },
  {
    title: "Insurance Eligibility & Prior Authorization",
    category: "Client, Partner & Patient Onboarding",
    description: "Automated and manual verification of active coverage, deductible status, and specialty referral requirements before the first billable encounter.",
    ownerRole: "head_of_ops",
    slaLabel: "Hard gate — before first billable encounter (≤ 48 hrs)",
    slaHours: 48,
    gateType: "Hard Gate",
    steps: [
      "Run real-time 270/271 eligibility check",
      "Confirm deductible, coinsurance, and out-of-pocket status",
      "Check referral / prior-auth requirement for genetic testing & imaging",
      "Submit prior authorization with clinical documentation",
      "Communicate estimated patient responsibility",
      "Record auth number and expiration in practice management system",
    ],
  },
  // Compliance, Legal & Risk Management
  {
    title: "Breach Notification & Incident Response",
    category: "Compliance, Legal & Risk Management",
    description: "Escalation matrix, forensic containment, and legal notification timelines including HHS OCR and affected individuals within 60 days.",
    ownerRole: "head_of_ops",
    slaLabel: "SLA — containment < 24 hrs; notifications ≤ 60 days",
    slaHours: 60 * 24,
    gateType: "SLA",
    steps: [
      "Intake incident and page Privacy + Security officers (escalation matrix)",
      "Contain: isolate systems, revoke credentials, preserve logs",
      "Engage forensics and outside counsel under privilege",
      "Complete HIPAA 4-factor breach risk assessment",
      "Notify affected individuals (≤ 60 days of discovery)",
      "Notify HHS OCR (and media if ≥ 500 in a state)",
      "Notify partner covered entities per BAA terms",
      "Post-incident review and corrective action plan",
    ],
  },
  {
    title: "Vendor Risk Management (VRM)",
    category: "Compliance, Legal & Risk Management",
    description: "Security questionnaire, SOC 2 Type II review, and BAA execution checklist before onboarding third-party software vendors.",
    ownerRole: "head_of_ops",
    slaLabel: "Hard gate — before any PHI is shared",
    slaHours: 14 * 24,
    gateType: "Hard Gate",
    steps: [
      "Business owner submits vendor intake + data-flow description",
      "Classify vendor risk tier (PHI access, criticality)",
      "Security questionnaire (SIG Lite / CAIQ) completed",
      "Review SOC 2 Type II report and bridge letter",
      "Execute BAA (if PHI) and MSA with security addendum",
      "Add to vendor register with renewal and re-review dates",
    ],
  },
  {
    title: "Change Management & Software Release",
    category: "Compliance, Legal & Risk Management",
    description: "Testing, documenting, and deploying code updates to production without disrupting clinical workflows or data integrity.",
    ownerRole: "implementation_lead",
    slaLabel: "Gate — CAB approval before production deploy",
    slaHours: 5 * 24,
    gateType: "Hard Gate",
    steps: [
      "Change request with risk rating and clinical-impact assessment",
      "Peer code review and automated test suite passing",
      "Staging validation incl. clinical workflow regression",
      "Change Advisory Board approval",
      "Deploy in low-volume window with rollback plan",
      "Post-deploy monitoring and release notes to clinical ops",
    ],
  },
  {
    title: "Access Revocation & Offboarding",
    category: "Compliance, Legal & Risk Management",
    description: "Immediate de-provisioning — less than 1 hour for involuntary termination — across EHR, VPN, SSO, and physical access.",
    ownerRole: "head_of_ops",
    slaLabel: "SLA — < 1 hr (involuntary); end of last day (voluntary)",
    slaHours: 1,
    gateType: "SLA",
    steps: [
      "HR triggers offboarding ticket with termination type",
      "Disable SSO and revoke active sessions / tokens",
      "Remove EHR and care-navigation console access",
      "Revoke VPN, cloud, and privileged credentials",
      "Deactivate badge / physical access; recover devices",
      "Transfer open patient panels and tasks",
      "Confirm de-provisioning in access register",
    ],
  },
  // Clinical Operations & QA
  {
    title: "Clinical Escalation & Emergency Triage",
    category: "Clinical Operations & Quality Assurance",
    description: "Red-flag symptom recognition, immediate transfer to 911/emergency services, and warm handoffs in telehealth / virtual care.",
    ownerRole: "clinical_lead",
    slaLabel: "SLA — red flags actioned < 15 min",
    slaHours: 1,
    gateType: "SLA",
    steps: [
      "Identify red-flag symptom (e.g. rapidly changing mass, skin changes, chest pain)",
      "Confirm patient's physical location and callback number",
      "Direct to 911 / nearest ED or conference in emergency services",
      "Warm handoff to receiving clinician with summary",
      "Document encounter and escalation timeline",
      "Licensed clinician follow-up within 24 hours",
    ],
  },
  {
    title: "Telehealth Technical Failure Contingency",
    category: "Clinical Operations & Quality Assurance",
    description: "Backup communication procedures, such as encrypted phone-line fallback, if video/connection drops mid-consultation.",
    ownerRole: "clinical_lead",
    slaLabel: "SLA — reconnect or fallback within 2 min",
    slaHours: 1,
    gateType: "SLA",
    steps: [
      "Attempt video reconnect (max 2 attempts)",
      "Switch to encrypted phone fallback using number confirmed at intake",
      "If unreachable, send secure message and schedule priority callback",
      "Document disruption and modality change in note",
      "Log incident ticket for telehealth vendor",
    ],
  },
  {
    title: "Peer Review & Quality Assurance (QA) Audits",
    category: "Clinical Operations & Quality Assurance",
    description: "Monthly/quarterly random chart audits measuring adherence to evidence-based clinical guidelines and diagnostic accuracy.",
    ownerRole: "clinical_lead",
    slaLabel: "Recurring — monthly sample, quarterly committee",
    slaHours: 30 * 24,
    gateType: "Recurring",
    steps: [
      "Pull random sample (≥ 5% of encounters per clinician)",
      "Score against NCCN / ACR guideline adherence rubric",
      "Assess risk-model accuracy and follow-up timeliness",
      "Blinded peer reviewer scoring",
      "Share individual feedback and remediation plans",
      "Report trends to Quality Committee",
    ],
  },
  {
    title: "Adverse Event & Patient Grievance Handling",
    category: "Clinical Operations & Quality Assurance",
    description: "Intake, root-cause analysis, and resolution tracking for clinical near-misses, adverse outcomes, or formal complaints.",
    ownerRole: "clinical_lead",
    slaLabel: "SLA — acknowledge < 24 hrs; resolve ≤ 30 days",
    slaHours: 30 * 24,
    gateType: "SLA",
    steps: [
      "Log event and classify severity",
      "Acknowledge patient / reporter within 24 hours",
      "Immediate patient-safety actions taken",
      "Root-cause analysis (5 Whys / fishbone)",
      "Corrective & preventive action (CAPA) assigned",
      "Written resolution to patient; close-out reviewed by Quality",
    ],
  },
  // RCM & Finance
  {
    title: "Medical Coding & Claim Scrubbing",
    category: "Revenue Cycle Management (RCM) & Finance",
    description: "Validation rules ensuring ICD-10 and CPT codes match clinical documentation prior to clearinghouse submission.",
    ownerRole: "head_of_ops",
    slaLabel: "SLA — claims submitted ≤ 72 hrs from encounter",
    slaHours: 72,
    gateType: "SLA",
    steps: [
      "Encounter note signed and locked",
      "Assign ICD-10 and CPT / HCPCS codes (incl. telehealth modifiers)",
      "Run scrubber edits (NCCI, LCD/NCD, payer-specific)",
      "Resolve scrubber exceptions with coder / clinician query",
      "Submit 837P to clearinghouse",
      "Confirm 277CA acceptance",
    ],
  },
  {
    title: "Denial Management & Appeals",
    category: "Revenue Cycle Management (RCM) & Finance",
    description: "Triage workflow for rejected/denied claims, root-cause categorization, and payer appeal deadlines.",
    ownerRole: "head_of_ops",
    slaLabel: "SLA — triage ≤ 5 days; appeal before payer deadline",
    slaHours: 5 * 24,
    gateType: "SLA",
    steps: [
      "Post 835 remittance and flag denials",
      "Categorize root cause (eligibility, auth, coding, medical necessity)",
      "Correct and resubmit, or prepare appeal letter",
      "Track payer-specific appeal deadline",
      "Escalate to payer rep if second-level appeal",
      "Feed root cause back to front-end prevention rules",
    ],
  },
  {
    title: "Patient Billing & Collections",
    category: "Revenue Cycle Management (RCM) & Finance",
    description: "Transparent invoicing cadence, payment plan eligibility criteria, and financial hardship guidelines.",
    ownerRole: "head_of_ops",
    slaLabel: "Recurring — 30/60/90-day statement cadence",
    slaHours: 90 * 24,
    gateType: "Recurring",
    steps: [
      "Send itemized statement after insurance adjudication",
      "Offer payment plan if balance exceeds threshold",
      "Screen for financial hardship / charity care eligibility",
      "Send 30 / 60-day reminders",
      "90-day final notice and supervisor review before any collections referral",
    ],
  },
  // Customer Support & Account Management
  {
    title: "Tiered Support Escalation (Non-Clinical vs. Clinical)",
    category: "Customer Support & Account Management",
    description: "Routing rules ensuring non-clinical agents never give medical advice and immediately escalate clinical questions to licensed staff.",
    ownerRole: "clinical_lead",
    slaLabel: "SLA — clinical questions to licensed staff < 15 min",
    slaHours: 1,
    gateType: "SLA",
    steps: [
      "Tier 1 agent classifies ticket (billing, tech, scheduling, clinical)",
      "Clinical keywords auto-flag; agent gives no medical advice",
      "Warm transfer to Tier 2 licensed nurse / NP",
      "Red flags routed to Clinical Escalation SOP",
      "Resolution documented and CSAT survey sent",
    ],
  },
  {
    title: "Quarterly Business Reviews (QBRs) for B2B Clients",
    category: "Customer Support & Account Management",
    description: "Standardized reporting templates tracking utilization, clinical outcomes, and ROI metrics for employer, health system, or payer partners.",
    ownerRole: "implementation_lead",
    slaLabel: "Recurring — quarterly, deck sent 5 days prior",
    slaHours: 90 * 24,
    gateType: "Recurring",
    steps: [
      "Pull utilization: eligible lives, engaged, risk-assessed",
      "Pull clinical outcomes: high-risk identified, time-to-diagnostic, stage at diagnosis",
      "Compute ROI: avoided late-stage treatment cost, imaging adherence",
      "Draft QBR deck from standard template",
      "Internal review with Clinical Lead and Head of Ops",
      "Deliver QBR; log renewal / expansion actions",
    ],
  },
];

export function sopPlaybookSeed() {
  const trackOf = new Map(SOP_CATEGORIES.map((c) => [c.name, c.track]));
  return SOPS.map((s, i) => ({
    ...s,
    code: `SOP-${String(i + 1).padStart(2, "0")}`,
    track: trackOf.get(s.category) ?? "operational",
    sortOrder: i + 1,
  }));
}

/** Seed runs reference playbooks by code; step state is expanded to the playbook's step count. */
export const sopRunSeed: {
  code: string;
  subjectLabel: string;
  initiatedByName: string;
  completedSteps: number;
  startedDaysAgo: number;
}[] = [
  { code: "SOP-01", subjectLabel: "Keiko Tanaka, NP-C — GA/NY/FL/MA", initiatedByName: "Credentialing Manager", completedSteps: 4, startedDaysAgo: 18 },
  { code: "SOP-01", subjectLabel: "Dr. Hannah Brooks — NY/MA/PA", initiatedByName: "Credentialing Manager", completedSteps: 6, startedDaysAgo: 26 },
  { code: "SOP-05", subjectLabel: "Gulf Coast Medical Alliance", initiatedByName: "Implementation — Team A", completedSteps: 4, startedDaysAgo: 40 },
  { code: "SOP-05", subjectLabel: "Hudson Valley Women's Care", initiatedByName: "Implementation — Team C", completedSteps: 3, startedDaysAgo: 52 },
  { code: "SOP-09", subjectLabel: "SignalVoice Telehealth renewal", initiatedByName: "Compliance Officer", completedSteps: 3, startedDaysAgo: 12 },
  { code: "SOP-14", subjectLabel: "Q4 '26 Monthly Chart Audit — November", initiatedByName: "Clinical Lead", completedSteps: 6, startedDaysAgo: 30 },
  { code: "SOP-20", subjectLabel: "Lakeshore Women's Health — Q4 '26 QBR", initiatedByName: "Implementation — Team A", completedSteps: 2, startedDaysAgo: 6 },
  { code: "SOP-08", subjectLabel: "INC-2026-014 — Secure fax BAA lapse", initiatedByName: "Compliance Officer", completedSteps: 2, startedDaysAgo: 2 },
];
