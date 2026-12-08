"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { USER_ROLES, users, type UserRole } from "@/db/schema";
import { createSession, DEMO_USER, destroySession } from "@/lib/auth";

export interface AuthFormState {
  error?: string;
  fields?: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyDbError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("DATABASE_URL")) return msg;
  console.error("[auth] database error", err);
  return "We couldn't reach the database. Check DATABASE_URL and try again.";
}

function isRole(v: string): v is UserRole {
  return (USER_ROLES as readonly string[]).includes(v);
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const organization = String(formData.get("organization") ?? "").trim();
  const fields = { fullName, email, role, organization };

  if (fullName.length < 2) return { error: "Please enter your full name.", fields };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid work email.", fields };
  if (!isRole(role)) return { error: "Please choose a role.", fields };
  if (organization.length < 2) return { error: "Please enter your organization.", fields };

  try {
    await ensureSchema();
    const db = await getDb();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return { error: "An operator with that email already exists — log in instead.", fields };
    const [created] = await db.insert(users).values({ fullName, email, role, organization }).returning({ id: users.id });
    await createSession(created.id);
  } catch (err) {
    return { error: friendlyDbError(err), fields };
  }
  redirect("/command");
}

export async function logInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const fields = { email, role };

  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid work email.", fields };
  if (!isRole(role)) return { error: "Please choose the role you signed up with.", fields };

  try {
    await ensureSchema();
    const db = await getDb();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return { error: "No operator found with that email. Sign up first, or use the demo login.", fields };
    if (user.role !== role) return { error: "That role doesn't match this operator's account.", fields };
    await createSession(user.id);
  } catch (err) {
    return { error: friendlyDbError(err), fields };
  }
  redirect("/command");
}

// Signature matches useActionState(prevState) so it can drive a pending/error UI.
export async function demoLoginAction(_prev?: AuthFormState): Promise<AuthFormState> {
  void _prev;
  try {
    await ensureSchema();
    const db = await getDb();
    const [user] = await db
      .insert(users)
      .values({ ...DEMO_USER, isDemo: true })
      .onConflictDoUpdate({ target: users.email, set: { fullName: DEMO_USER.fullName, role: DEMO_USER.role } })
      .returning({ id: users.id });
    await createSession(user.id);
  } catch (err) {
    return { error: friendlyDbError(err) };
  }
  redirect("/command");
}

export async function signOutAction() {
  await destroySession();
  redirect("/login");
}
