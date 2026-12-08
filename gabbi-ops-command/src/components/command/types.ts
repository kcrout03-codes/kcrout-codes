import type { DashboardData } from "@/lib/dashboard";

export type { DashboardData };
export interface Operator {
  id: number;
  fullName: string;
  email: string;
  role: string;
  organization: string;
  canEdit: boolean;
}
