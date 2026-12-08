import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/AuthCard";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign Up — Gabbi Ops Command" };

export default async function Page() {
  let signedIn = false;
  try {
    signedIn = Boolean(await getCurrentUser());
  } catch {
    // DB unavailable: still render the form; the action surfaces a friendly error.
  }
  if (signedIn) redirect("/command");
  return <AuthCard mode="signup" />;
}
