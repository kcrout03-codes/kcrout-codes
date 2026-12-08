import { Building2, ClipboardList, Landmark, LineChart, ShieldCheck } from "lucide-react";

export const TABS = [
  { id: "scale", label: "$100M Scale & Unit Economics", short: "Scale", icon: LineChart },
  { id: "pipeline", label: "Partner Go-Live Pipeline", short: "Pipeline", icon: Building2 },
  { id: "states", label: "Multi-State MSO/PC & Licensing", short: "MSO/PC", icon: Landmark },
  { id: "automation", label: "Automation, Vendors & HIPAA", short: "HIPAA", icon: ShieldCheck },
  { id: "sops", label: "Onboarding & Operational SOPs", short: "SOPs", icon: ClipboardList },
] as const;
export type TabId = (typeof TABS)[number]["id"];

export function isTabId(v: string | undefined): v is TabId {
  return TABS.some((t) => t.id === v);
}
