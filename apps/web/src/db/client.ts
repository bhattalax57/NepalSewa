import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import { cache } from "react";
import * as schema from "./schema";

export type DB = ReturnType<typeof drizzle<typeof schema>>;

/** Drizzle client bound to the D1 `DB` binding of the current request. */
export const getDb = cache(async (): Promise<DB> => {
  const { env } = await getCloudflareContext({ async: true });
  const d1 = (env as unknown as { DB?: D1Database }).DB;
  if (!d1) throw new Error("D1 binding `DB` is not configured for this Worker.");
  return drizzle(d1, { schema });
});

export { schema };
