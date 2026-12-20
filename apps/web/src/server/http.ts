import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import type { ZodError } from "zod";
import * as schema from "@/db/schema";
import { sha256Hex } from "./crypto";
import type { DB } from "./orders";

export async function getEnv() {
  return (await getCloudflareContext({ async: true })).env;
}

export async function getDb(): Promise<DB> {
  return drizzle((await getEnv()).DB, { schema });
}

const NO_STORE = { "Cache-Control": "no-store" };

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(data, { status, headers: { ...NO_STORE, ...headers } });

export const error = (status: number, code: string, extra: Record<string, unknown> = {}) => json({ error: code, ...extra }, status);

export const badInput = (e: ZodError) =>
  error(400, "invalid_input", { fields: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });

/** Client IP hashed with a secret salt, so raw IPs are never stored. */
export async function ipKey(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const salt = (await getEnv()).IP_HASH_SALT ?? "dev-only-salt";
  return (await sha256Hex(`${salt}:${ip}`)).slice(0, 32);
}

/**
 * CSRF defence for state-changing requests, on top of SameSite=Strict cookies:
 * the browser's Origin must be this site, and the body must be JSON (which a
 * cross-site HTML form cannot send without a CORS preflight).
 */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  // The Host header is what the browser addressed; the framework may rebuild req.url differently.
  const host = req.headers.get("host") ?? new URL(req.url).host;
  if (!origin) return false;
  try {
    if (new URL(origin).host !== host) return false;
  } catch {
    return false;
  }
  return (req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");
}

export async function readJson(req: Request) {
  const text = await req.text();
  if (text.length > 20_000) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
