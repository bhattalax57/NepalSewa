import { and, eq, gt, lt, isNull, sql } from "drizzle-orm";
import { adminSessions, adminUsers } from "@/db/schema";
import { DUMMY_HASH, randomToken, sha256Hex, verifyPassword } from "./crypto";
import type { Actor, DB } from "./orders";

/** __Host- prefix: browser only accepts it over HTTPS, for this exact host, path /. */
export const SESSION_COOKIE = "__Host-nos_admin";
export const SESSION_TTL = 12 * 60 * 60;
const MAX_FAILED = 5;
const LOCK_SECONDS = 15 * 60;

export type AdminSession = Actor & { fullName: string; email: string };

const nowSec = () => Math.floor(Date.now() / 1000);

export async function login(db: DB, email: string, password: string, meta: { ipHash: string; userAgent: string | null }) {
  const t = nowSec();
  const [u] = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  // Always run the hash so unknown emails take as long as wrong passwords.
  const ok = await verifyPassword(password, u?.passwordHash ?? DUMMY_HASH);
  if (!u || u.disabledAt) return { ok: false as const, reason: "invalid" as const };
  if (u.lockedUntil && u.lockedUntil > t) return { ok: false as const, reason: "locked" as const };
  if (!ok) {
    const failed = u.failedLogins + 1;
    await db
      .update(adminUsers)
      .set({ failedLogins: failed >= MAX_FAILED ? 0 : failed, lockedUntil: failed >= MAX_FAILED ? t + LOCK_SECONDS : u.lockedUntil })
      .where(eq(adminUsers.id, u.id));
    return { ok: false as const, reason: failed >= MAX_FAILED ? ("locked" as const) : ("invalid" as const) };
  }
  const token = randomToken();
  await db.batch([
    db.update(adminUsers).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: t }).where(eq(adminUsers.id, u.id)),
    db.insert(adminSessions).values({ idHash: await sha256Hex(token), adminId: u.id, expiresAt: t + SESSION_TTL, ipHash: meta.ipHash, userAgent: meta.userAgent?.slice(0, 300) ?? null }),
    db.delete(adminSessions).where(lt(adminSessions.expiresAt, t)),
  ]);
  return { ok: true as const, token };
}

export async function sessionFromToken(db: DB, token: string | undefined): Promise<AdminSession | null> {
  if (!token || token.length > 100) return null;
  const [s] = await db
    .select({ id: adminUsers.id, role: adminUsers.role, fullName: adminUsers.fullName, email: adminUsers.email })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminId))
    .where(and(eq(adminSessions.idHash, await sha256Hex(token)), gt(adminSessions.expiresAt, nowSec()), isNull(adminUsers.disabledAt)))
    .limit(1);
  return s ?? null;
}

export async function logout(db: DB, token: string | undefined) {
  if (token) await db.delete(adminSessions).where(eq(adminSessions.idHash, await sha256Hex(token)));
}

export const sessionCookie = (token: string) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL}`;
export const clearCookie = () => `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function readSessionCookie(req: Request) {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === SESSION_COOKIE) return part.slice(i + 1);
  }
  return undefined;
}

/** Number of active admin accounts; used by the setup script check. */
export async function adminCount(db: DB) {
  const [r] = await db.select({ n: sql<number>`count(*)` }).from(adminUsers).where(isNull(adminUsers.disabledAt));
  return r.n;
}
