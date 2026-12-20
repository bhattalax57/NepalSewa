import type { NextRequest } from "next/server";
import { getPublicTracking } from "@/server/orders";
import { error, getDb, ipKey, json } from "@/server/http";
import { hit, LIMITS } from "@/server/ratelimit";
import { trackingCode } from "@/server/validation";

/** Public order lookup by tracking code. Returns no personal information. */
export async function GET(req: NextRequest) {
  const db = await getDb();
  if (!(await hit(db, `track:${await ipKey(req)}`, LIMITS.track.limit, LIMITS.track.window))) return error(429, "rate_limited");
  const code = trackingCode.safeParse(req.nextUrl.searchParams.get("code") ?? "");
  if (!code.success) return error(400, "invalid_code");
  const order = await getPublicTracking(db, code.data);
  return order ? json(order) : error(404, "not_found");
}
