import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CommandCenter } from "@/components/command/CommandCenter";
import { isTabId } from "@/components/command/tabs";
import { SetupNotice } from "@/components/command/SetupNotice";
import type { User } from "@/db/schema";
import { canEdit, getCurrentUser } from "@/lib/auth";
import { getDashboardData, type DashboardData } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Command Center — Gabbi Ops Command" };

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Unknown error";
}

export default async function CommandPage({ searchParams }: { searchParams: Promise<{ tab?: string; sop?: string }> }) {
  let user: User | null;
  try {
    user = await getCurrentUser();
  } catch (err) {
    return <SetupNotice message={errorMessage(err)} />;
  }
  if (!user) redirect("/login");

  let data: DashboardData;
  try {
    data = await getDashboardData();
  } catch (err) {
    console.error("[command] failed to load dashboard", err);
    return <SetupNotice message={errorMessage(err)} />;
  }

  const { tab, sop } = await searchParams;
  const initialTab = isTabId(tab) ? tab : "scale";

  return (
    <CommandCenter
      key={user.id}
      initialTab={initialTab}
      initialSop={sop ?? null}
      data={data}
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        organization: user.organization,
        canEdit: canEdit(user),
      }}
    />
  );
}
