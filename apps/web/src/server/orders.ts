/**
 * Order tracking data layer. Every query goes through Drizzle, which sends
 * parameterised (prepared) statements to D1. Functions take the database as an
 * argument so tests can run them against a real local D1.
 */
import { and, count, desc, eq, or, sql, type SQL } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { customers, orderStatusHistory, serviceOrders } from "@/db/schema";
import { services as catalogue } from "@/content/catalogue";
import type { OrderStatus } from "@/lib/orders";
import { generateTrackingCode } from "./crypto";
import type { AdminCreateOrderInput, AdminUpdateOrderInput, PublicOrderInput } from "./validation";

export type DB = DrizzleD1Database<typeof schema>;
export type Actor = { id: number; role: schema.AdminRole };

const nowSec = () => Math.floor(Date.now() / 1000);

/** Services a customer may order on the website: published ones, plus "other". */
export function publicServiceOptions() {
  return catalogue.filter((s) => s.status === "published").map((s) => ({ slug: s.slug, name: s.name }));
}

/** Staff may record orders for any catalogue service, drafts included. */
export function allServiceOptions() {
  return catalogue.map((s) => ({ slug: s.slug, name: s.name, published: s.status === "published" }));
}

export function serviceNames(slug: string, publicOnly: boolean) {
  if (slug === "other") return { en: "Other service", ne: "अन्य सेवा" };
  const s = catalogue.find((x) => x.slug === slug && (!publicOnly || x.status === "published"));
  return s ? { en: s.name.en, ne: s.name.ne ?? null } : null;
}

export class OrderError extends Error {
  constructor(
    public code: "unknown_service" | "not_found" | "forbidden" | "code_collision",
    message = code,
  ) {
    super(message);
  }
}

/** Reuses the customer with the same phone and name, otherwise creates one. */
async function upsertCustomer(db: DB, c: { name: string; phone: string; email: string | null; address?: string | null }) {
  const existing = await db
    .select({ id: customers.id, email: customers.email, address: customers.address })
    .from(customers)
    .where(and(eq(customers.phone, c.phone), sql`lower(${customers.fullName}) = lower(${c.name})`))
    .limit(1);
  if (existing[0]) {
    const patch: Partial<typeof customers.$inferInsert> = {};
    if (c.email && !existing[0].email) patch.email = c.email;
    if (c.address && !existing[0].address) patch.address = c.address;
    if (Object.keys(patch).length) await db.update(customers).set({ ...patch, updatedAt: nowSec() }).where(eq(customers.id, existing[0].id));
    return existing[0].id;
  }
  const [row] = await db
    .insert(customers)
    .values({ fullName: c.name, phone: c.phone, email: c.email, address: c.address ?? null })
    .returning({ id: customers.id });
  return row.id;
}

type NewOrder = {
  customer: { name: string; phone: string; email: string | null; address?: string | null };
  service: string;
  message: string | null;
  source: "website" | "admin";
  internalNotes?: string | null;
  publicRemark?: string | null;
  estimatedCompletionAt?: number | null;
  actor?: Actor;
};

async function insertOrder(db: DB, o: NewOrder) {
  const names = serviceNames(o.service, o.source === "website");
  if (!names) throw new OrderError("unknown_service");
  const customerId = await upsertCustomer(db, o.customer);
  // 40 random bits make a clash very unlikely; the unique index guarantees it and we retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    const trackingCode = generateTrackingCode();
    try {
      const [order] = await db
        .insert(serviceOrders)
        .values({
          trackingCode,
          customerId,
          serviceSlug: o.service,
          serviceNameEn: names.en,
          serviceNameNe: names.ne,
          customerMessage: o.message,
          internalNotes: o.internalNotes ?? null,
          publicRemark: o.publicRemark ?? null,
          estimatedCompletionAt: o.estimatedCompletionAt ?? null,
          source: o.source,
          createdBy: o.actor?.id ?? null,
          assignedTo: o.actor?.role === "staff" ? o.actor.id : null,
        })
        .returning({ id: serviceOrders.id, trackingCode: serviceOrders.trackingCode });
      await db.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: null,
        toStatus: "received",
        publicRemark: o.publicRemark ?? null,
        changedBy: o.actor?.id ?? null,
      });
      return order;
    } catch (e) {
      if (!/UNIQUE constraint failed: service_orders\.tracking_code/.test(String((e as Error)?.cause ?? e))) throw e;
    }
  }
  throw new OrderError("code_collision");
}

export const createPublicOrder = (db: DB, i: PublicOrderInput) =>
  insertOrder(db, { customer: { name: i.name, phone: i.phone, email: i.email }, service: i.service, message: i.message, source: "website" });

export const createAdminOrder = (db: DB, i: AdminCreateOrderInput, actor: Actor) =>
  insertOrder(db, {
    customer: { name: i.name, phone: i.phone, email: i.email, address: i.address },
    service: i.service,
    message: i.message,
    source: "admin",
    internalNotes: i.internalNotes,
    publicRemark: i.publicRemark,
    estimatedCompletionAt: i.estimatedCompletion,
    actor,
  });

/**
 * The only data the public tracking page ever receives. Fields are picked one by one:
 * no customer name, phone, email, address, message, internal notes or staff identity.
 */
export async function getPublicTracking(db: DB, code: string) {
  const [o] = await db
    .select({
      id: serviceOrders.id,
      trackingCode: serviceOrders.trackingCode,
      serviceNameEn: serviceOrders.serviceNameEn,
      serviceNameNe: serviceOrders.serviceNameNe,
      status: serviceOrders.status,
      publicRemark: serviceOrders.publicRemark,
      estimatedCompletionAt: serviceOrders.estimatedCompletionAt,
      createdAt: serviceOrders.createdAt,
      updatedAt: serviceOrders.updatedAt,
      completedAt: serviceOrders.completedAt,
    })
    .from(serviceOrders)
    .where(eq(serviceOrders.trackingCode, code))
    .limit(1);
  if (!o) return null;
  const history = await db
    .select({ status: orderStatusHistory.toStatus, remark: orderStatusHistory.publicRemark, at: orderStatusHistory.createdAt })
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, o.id))
    .orderBy(orderStatusHistory.createdAt, orderStatusHistory.id);
  return {
    trackingCode: o.trackingCode,
    service: { en: o.serviceNameEn, ne: o.serviceNameNe },
    status: o.status,
    publicRemark: o.publicRemark,
    estimatedCompletionAt: o.estimatedCompletionAt,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    completedAt: o.completedAt,
    history,
  };
}
export type PublicTracking = NonNullable<Awaited<ReturnType<typeof getPublicTracking>>>;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
/** Staff only see orders assigned to them; admins see everything. */
const scope = (actor: Actor): SQL | undefined => (actor.role === "staff" ? eq(serviceOrders.assignedTo, actor.id) : undefined);

export const PAGE_SIZE = 25;

export async function listOrders(db: DB, actor: Actor, q: { q: string; status: string; service: string; page: number }) {
  const where: (SQL | undefined)[] = [scope(actor)];
  if (q.status) where.push(eq(serviceOrders.status, q.status as OrderStatus));
  if (q.service) where.push(eq(serviceOrders.serviceSlug, q.service));
  if (q.q) {
    const term = `%${escapeLike(q.q)}%`;
    const digits = q.q.replace(/\D/g, "");
    where.push(
      or(
        sql`${serviceOrders.trackingCode} LIKE ${`%${escapeLike(q.q.toUpperCase())}%`} ESCAPE '\\'`,
        sql`${customers.fullName} LIKE ${term} ESCAPE '\\'`,
        digits.length >= 4 ? sql`${customers.phone} LIKE ${`%${digits}%`}` : undefined,
      ),
    );
  }
  const cond = and(...where);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: serviceOrders.id,
        trackingCode: serviceOrders.trackingCode,
        serviceSlug: serviceOrders.serviceSlug,
        serviceNameEn: serviceOrders.serviceNameEn,
        status: serviceOrders.status,
        customerName: customers.fullName,
        customerPhone: customers.phone,
        createdAt: serviceOrders.createdAt,
        updatedAt: serviceOrders.updatedAt,
      })
      .from(serviceOrders)
      .innerJoin(customers, eq(customers.id, serviceOrders.customerId))
      .where(cond)
      .orderBy(desc(serviceOrders.createdAt), desc(serviceOrders.id))
      .limit(PAGE_SIZE)
      .offset((q.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(serviceOrders).innerJoin(customers, eq(customers.id, serviceOrders.customerId)).where(cond),
  ]);
  return { rows, total, page: q.page, pageSize: PAGE_SIZE };
}

const PENDING: OrderStatus[] = ["received", "pending_verification", "documents_required", "verified", "on_hold"];

export async function orderStats(db: DB, actor: Actor) {
  const rows = await db.select({ status: serviceOrders.status, n: count() }).from(serviceOrders).where(scope(actor)).groupBy(serviceOrders.status);
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>;
  const sum = (ss: OrderStatus[]) => ss.reduce((a, s) => a + (by[s] ?? 0), 0);
  return {
    total: rows.reduce((a, r) => a + r.n, 0),
    pending: sum(PENDING),
    processing: by.processing ?? 0,
    completed: by.completed ?? 0,
    byStatus: by,
  };
}

async function loadScoped(db: DB, actor: Actor, id: number) {
  const [o] = await db.select().from(serviceOrders).where(and(eq(serviceOrders.id, id), scope(actor))).limit(1);
  if (!o) throw new OrderError("not_found");
  return o;
}

export async function getOrderDetail(db: DB, actor: Actor, id: number) {
  const o = await loadScoped(db, actor, id);
  const [[customer], history] = await Promise.all([
    db.select().from(customers).where(eq(customers.id, o.customerId)).limit(1),
    db
      .select({
        id: orderStatusHistory.id,
        fromStatus: orderStatusHistory.fromStatus,
        toStatus: orderStatusHistory.toStatus,
        publicRemark: orderStatusHistory.publicRemark,
        changedBy: schema.adminUsers.fullName,
        createdAt: orderStatusHistory.createdAt,
      })
      .from(orderStatusHistory)
      .leftJoin(schema.adminUsers, eq(schema.adminUsers.id, orderStatusHistory.changedBy))
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(desc(orderStatusHistory.createdAt), desc(orderStatusHistory.id)),
  ]);
  return { order: o, customer, history };
}

export async function updateOrder(db: DB, actor: Actor, id: number, i: AdminUpdateOrderInput) {
  const o = await loadScoped(db, actor, id);
  const t = nowSec();
  const orderPatch: Partial<typeof serviceOrders.$inferInsert> = { updatedAt: t };
  if (i.service !== undefined && i.service !== o.serviceSlug) {
    const names = serviceNames(i.service, false);
    if (!names) throw new OrderError("unknown_service");
    Object.assign(orderPatch, { serviceSlug: i.service, serviceNameEn: names.en, serviceNameNe: names.ne });
  }
  if (i.internalNotes !== undefined) orderPatch.internalNotes = i.internalNotes;
  if (i.estimatedCompletion !== undefined) orderPatch.estimatedCompletionAt = i.estimatedCompletion;
  const custPatch: Partial<typeof customers.$inferInsert> = {};
  if (i.name !== undefined) custPatch.fullName = i.name;
  if (i.phone !== undefined) custPatch.phone = i.phone;
  if (i.email !== undefined) custPatch.email = i.email;
  if (i.address !== undefined) custPatch.address = i.address;
  const updOrder = db.update(serviceOrders).set(orderPatch).where(eq(serviceOrders.id, id));
  if (Object.keys(custPatch).length) {
    await db.batch([updOrder, db.update(customers).set({ ...custPatch, updatedAt: t }).where(eq(customers.id, o.customerId))]);
  } else {
    await updOrder;
  }
}

/** Changes status and records it in the history in one atomic D1 batch. */
export async function changeStatus(db: DB, actor: Actor, id: number, status: OrderStatus, publicRemark: string | null) {
  const o = await loadScoped(db, actor, id);
  const t = nowSec();
  await db.batch([
    db
      .update(serviceOrders)
      .set({
        status,
        publicRemark,
        updatedAt: t,
        completedAt: status === "completed" ? (o.completedAt ?? t) : null,
      })
      .where(eq(serviceOrders.id, id)),
    db.insert(orderStatusHistory).values({ orderId: id, fromStatus: o.status, toStatus: status, publicRemark, changedBy: actor.id, createdAt: t }),
  ]);
}

/** Service slugs that have at least one order, for the admin filter. */
export async function orderedServices(db: DB, actor: Actor) {
  return db
    .selectDistinct({ slug: serviceOrders.serviceSlug, name: serviceOrders.serviceNameEn })
    .from(serviceOrders)
    .where(scope(actor))
    .orderBy(serviceOrders.serviceNameEn);
}

