import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { sessions, users, type User } from "@/db/schema";

export const SESSION_COOKIE = "gabbi_ops_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const DEMO_USER = {
  fullName: "Head of Operations — Demo",
  email: "demo.head-of-ops@gabbi-ops.demo",
  role: "head_of_ops" as const,
  organization: "Gabbi",
};

/** Persist a new session row and set the httpOnly cookie. */
export async function createSession(userId: number) {
  const db = await getDb();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ token, userId, expiresAt });
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userId));

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const db = await getDb();
      await db.delete(sessions).where(eq(sessions.token, token));
    } catch {
      // Sign-out must always succeed locally even if the DB is unreachable.
    }
  }
  jar.delete(SESSION_COOKIE);
}

/** Resolve the signed-in operator from the session cookie, or null. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const db = await getDb();
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row?.user ?? null;
}

export function canEdit(user: Pick<User, "role">) {
  return user.role !== "viewer";
}
