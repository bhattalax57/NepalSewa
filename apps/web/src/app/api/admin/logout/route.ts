import { clearCookie, logout, readSessionCookie } from "@/server/auth";
import { error, getDb, json, sameOrigin } from "@/server/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return error(403, "bad_origin");
  await logout(await getDb(), readSessionCookie(req));
  return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
}
