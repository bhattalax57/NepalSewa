import "server-only";
import { getDb, schema } from "@/db/client";
import { clientIpHash } from "./session";

/**
 * Record an admin action. Never pass passwords, tokens or document contents in `details`.
 */
export async function audit(
  actorId: number | null,
  action: string,
  entity: string,
  entityId?: string | number | null,
  details?: Record<string, unknown>,
) {
  const db = await getDb();
  await db.insert(schema.auditLogs).values({
    actorId,
    action,
    entity,
    entityId: entityId == null ? null : String(entityId),
    details: details ?? null,
    ipHash: await clientIpHash(),
  });
}
