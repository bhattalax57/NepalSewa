import { readSessionCookie, sessionFromToken, type AdminSession } from "./auth";
import { error, getDb, sameOrigin } from "./http";
import { OrderError, type DB } from "./orders";

type Handler = (ctx: { db: DB; admin: AdminSession }) => Promise<Response>;

/**
 * Wraps every admin API handler: a valid session is required, and requests that
 * change data must come from this site's own pages (Origin + JSON check).
 */
export async function withAdmin(req: Request, handler: Handler) {
  if (req.method !== "GET" && req.method !== "HEAD" && !sameOrigin(req)) return error(403, "bad_origin");
  const db = await getDb();
  const admin = await sessionFromToken(db, readSessionCookie(req));
  if (!admin) return error(401, "unauthenticated");
  try {
    return await handler({ db, admin });
  } catch (e) {
    if (e instanceof OrderError) return error(e.code === "not_found" ? 404 : e.code === "forbidden" ? 403 : 400, e.code);
    console.error("admin api error", e);
    return error(500, "server_error");
  }
}

export const parseId = (raw: string) => (/^\d{1,10}$/.test(raw) ? Number(raw) : null);
