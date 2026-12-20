import { sql } from "drizzle-orm";
import { rateLimits } from "@/db/schema";
import type { DB } from "./orders";

/**
 * Fixed-window rate limit stored in D1. One atomic UPSERT per request returns the
 * new count, so concurrent requests cannot both slip under the limit.
 * Returns true when the request is allowed.
 */
export async function hit(db: DB, key: string, limit: number, windowSec: number, now = Math.floor(Date.now() / 1000)) {
  const windowStart = now - (now % windowSec);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.windowStart], set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  // Housekeeping: now and then drop windows older than a day.
  if (Math.random() < 0.02) await db.delete(rateLimits).where(sql`${rateLimits.windowStart} < ${now - 86_400}`);
  return row.count <= limit;
}

export const LIMITS = {
  track: { limit: 30, window: 600 },
  order: { limit: 5, window: 3600 },
  loginIp: { limit: 10, window: 900 },
} as const;
