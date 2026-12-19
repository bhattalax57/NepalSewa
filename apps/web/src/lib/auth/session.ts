import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect, forbidden } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/db/client";
import { randomToken, sha256Hex } from "./crypto";
import { effectivePermissions, isStaffRole, type Permission, type StaffRole } from "./permissions";

export const SESSION_COOKIE = "__Host-nos_session";
/** Idle timeout: a session expires after 12 hours without activity. */
export const SESSION_IDLE_SECONDS = 12 * 60 * 60;
/** Absolute limit: sign in again at least every 7 days. */
export const SESSION_MAX_SECONDS = 7 * 24 * 60 * 60;

const nowSec = () => Math.floor(Date.now() / 1000);

export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return sha256Hex(`ip:${ip}`);
}

export async function createSession(userId: number) {
  const db = await getDb();
  const token = randomToken(32);
  const h = await headers();
  await db.insert(schema.sessions).values({
    idHash: await sha256Hex(token),
    userId,
    expiresAt: nowSec() + SESSION_IDLE_SECONDS,
    ipHash: await clientIpHash(),
    userAgent: (h.get("user-agent") ?? "").slice(0, 200),
  });
  // Opportunistic clean-up of expired sessions.
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, nowSec()));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    // No maxAge: the cookie ends with the browser session; the server enforces expiry.
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.idHash, await sha256Hex(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export type AdminUser = {
  id: number;
  email: string;
  fullName: string;
  role: StaffRole;
  permissions: Set<Permission>;
};

/** The signed-in staff member for this request, or null. */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const idHash = await sha256Hex(token);
  const now = nowSec();
  const row = await db
    .select({ s: schema.sessions, u: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.idHash, idHash), gt(schema.sessions.expiresAt, now)))
    .get();
  if (!row) return null;
  const { s, u } = row;
  if (u.disabledAt || !isStaffRole(u.role) || now - s.createdAt > SESSION_MAX_SECONDS) return null;

  // Sliding idle timeout; write at most every 10 minutes to save D1 writes.
  if (s.expiresAt - now < SESSION_IDLE_SECONDS - 600) {
    await db
      .update(schema.sessions)
      .set({ expiresAt: now + SESSION_IDLE_SECONDS })
      .where(eq(schema.sessions.idHash, idHash));
  }

  const overrides = await db
    .select({ p: schema.rolePermissions.permission })
    .from(schema.rolePermissions)
    .where(eq(schema.rolePermissions.role, u.role));
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    permissions: effectivePermissions(u.role, overrides.map((o) => o.p)),
  };
});

/** Use at the top of every admin page and server action. */
export async function requireAdmin(permission?: Permission): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  if (permission && !user.permissions.has(permission)) forbidden();
  return user;
}

export const can = (user: AdminUser, p: Permission) => user.permissions.has(p);

export async function countUsers(): Promise<number> {
  const db = await getDb();
  const r = await db.select({ n: sql<number>`count(*)` }).from(schema.users).get();
  return r?.n ?? 0;
}
