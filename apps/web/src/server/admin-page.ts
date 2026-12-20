import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionFromToken } from "./auth";
import { getDb } from "./http";

/** For admin server components: returns the signed-in admin or redirects to the login page. */
export async function requireAdminPage() {
  const db = await getDb();
  const admin = await sessionFromToken(db, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!admin) redirect("/admin/login");
  return { db, admin };
}
