import { createPublicOrder, OrderError } from "@/server/orders";
import { badInput, error, getDb, ipKey, json, readJson, sameOrigin } from "@/server/http";
import { hit, LIMITS } from "@/server/ratelimit";
import { publicOrderInput } from "@/server/validation";

/** Public order form. Returns only the tracking code. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return error(403, "bad_origin");
  const db = await getDb();
  if (!(await hit(db, `order:${await ipKey(req)}`, LIMITS.order.limit, LIMITS.order.window))) return error(429, "rate_limited");
  const parsed = publicOrderInput.safeParse(await readJson(req));
  if (!parsed.success) return badInput(parsed.error);
  try {
    const order = await createPublicOrder(db, parsed.data);
    return json({ trackingCode: order.trackingCode }, 201);
  } catch (e) {
    if (e instanceof OrderError) return error(400, e.code);
    console.error("order create failed", e);
    return error(500, "server_error");
  }
}
