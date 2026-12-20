import { z } from "zod";
import { ORDER_STATUS, TRACKING_CODE_RE, normalisePhone, normaliseTrackingCode } from "@/lib/orders";

/** Trims, removes control characters and collapses runs of blank lines. React escapes on output. */
const clean = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim())
    .pipe(z.string().max(max));

const optionalText = (max: number) =>
  clean(max)
    .nullish()
    .transform((v) => v || null);

const name = clean(120).pipe(z.string().min(2));
const phone = z
  .string()
  .transform(normalisePhone)
  .pipe(z.string().regex(/^\d{7,15}$/, "Enter a valid phone number"));
const email = z
  .string()
  .trim()
  .max(200)
  .nullish()
  .transform((v) => (v ? v.toLowerCase() : null))
  .pipe(z.email().nullable());
const serviceSlug = z.string().trim().regex(/^[a-z0-9-]{1,80}$/);
/** YYYY-MM-DD from a date input, stored as unix seconds (UTC midnight). */
const dateOnly = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")])
  .nullish()
  .transform((v) => (v ? Math.floor(Date.parse(`${v}T00:00:00Z`) / 1000) : null))
  .pipe(z.number().int().positive().nullable());

export const trackingCode = z
  .string()
  .max(40)
  .transform(normaliseTrackingCode)
  .pipe(z.string().regex(TRACKING_CODE_RE));

export const publicOrderInput = z.object({
  name,
  phone,
  email,
  service: serviceSlug,
  message: optionalText(2000),
  /** Honeypot: real people never see or fill this field. */
  website: z.string().max(0).optional(),
});
export type PublicOrderInput = z.infer<typeof publicOrderInput>;

export const adminCreateOrderInput = z.object({
  name,
  phone,
  email,
  address: optionalText(300),
  service: serviceSlug,
  message: optionalText(2000),
  internalNotes: optionalText(5000),
  publicRemark: optionalText(1000),
  estimatedCompletion: dateOnly,
});
export type AdminCreateOrderInput = z.infer<typeof adminCreateOrderInput>;

export const adminUpdateOrderInput = z
  .object({
    name,
    phone,
    email,
    address: optionalText(300),
    service: serviceSlug,
    internalNotes: optionalText(5000),
    estimatedCompletion: dateOnly,
  })
  .partial();
export type AdminUpdateOrderInput = z.infer<typeof adminUpdateOrderInput>;

/** Parses a PATCH body and keeps only the fields the client actually sent, so omitted fields are left alone. */
export function parseAdminUpdate(raw: unknown) {
  const r = adminUpdateOrderInput.safeParse(raw);
  if (!r.success || !raw || typeof raw !== "object") return r;
  const sent = new Set(Object.keys(raw));
  const data = Object.fromEntries(Object.entries(r.data).filter(([k]) => sent.has(k))) as AdminUpdateOrderInput;
  return { ...r, data };
}

export const statusChangeInput = z.object({
  status: z.enum(ORDER_STATUS),
  publicRemark: optionalText(1000),
});

export const orderListQuery = z.object({
  q: z.string().trim().max(100).optional().default(""),
  status: z.union([z.enum(ORDER_STATUS), z.literal("")]).optional().default(""),
  service: z.union([serviceSlug, z.literal("")]).optional().default(""),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
});

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  password: z.string().min(1).max(200),
});
