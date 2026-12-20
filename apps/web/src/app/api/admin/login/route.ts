import { login, sessionCookie } from "@/server/auth";
import { error, getDb, ipKey, json, readJson, sameOrigin } from "@/server/http";
import { hit, LIMITS } from "@/server/ratelimit";
import { loginInput } from "@/server/validation";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return error(403, "bad_origin");
  const db = await getDb();
  const ipHash = await ipKey(req);
  if (!(await hit(db, `login:${ipHash}`, LIMITS.loginIp.limit, LIMITS.loginIp.window))) return error(429, "rate_limited");
  const parsed = loginInput.safeParse(await readJson(req));
  if (!parsed.success) return error(401, "invalid");
  const r = await login(db, parsed.data.email, parsed.data.password, { ipHash, userAgent: req.headers.get("user-agent") });
  if (!r.ok) return error(r.reason === "locked" ? 423 : 401, r.reason);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(r.token) });
}
