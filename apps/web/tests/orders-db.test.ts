/**
 * Integration tests against a real local D1 (workerd's SQLite, through Wrangler's
 * platform proxy). Both migrations are applied to an empty database first.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPlatformProxy } from "wrangler";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { hashPassword } from "@/server/crypto";
import { login, sessionFromToken, logout } from "@/server/auth";
import { changeStatus, createAdminOrder, createPublicOrder, getOrderDetail, getPublicTracking, listOrders, orderStats, updateOrder, OrderError, type DB } from "@/server/orders";
import { hit } from "@/server/ratelimit";
import { adminCreateOrderInput, parseAdminUpdate, publicOrderInput } from "@/server/validation";

let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;
let db: DB;
const admin = { id: 1, role: "admin" as const };
const staff = { id: 2, role: "staff" as const };

beforeAll(async () => {
  proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
  const dir = path.resolve(__dirname, "../drizzle");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(path.join(dir, f), "utf8").split("--> statement-breakpoint")) {
      if (stmt.trim()) await proxy.env.DB.prepare(stmt).run();
    }
  }
  db = drizzle(proxy.env.DB, { schema });
  const pw = await hashPassword("test-password-123");
  await db.insert(schema.adminUsers).values([
    { email: "owner@example.com", fullName: "Owner", passwordHash: pw, role: "admin" },
    { email: "staff@example.com", fullName: "Staff", passwordHash: pw, role: "staff" },
  ]);
}, 60_000);
afterAll(async () => proxy?.dispose());

describe("orders on D1", () => {
  let code = "";
  let id = 0;

  it("creates a public order with a unique tracking code and first history entry", async () => {
    const input = publicOrderInput.parse({ name: "Ram Bahadur", phone: "9812345678", service: "police-clearance", message: "Passport no. 12345" });
    const o = await createPublicOrder(db, input);
    expect(o.trackingCode).toMatch(/^NOS-\d{4}-[0-9A-Z]{8}$/);
    code = o.trackingCode;
    id = o.id;
    const t = await getPublicTracking(db, code);
    expect(t?.status).toBe("received");
    expect(t?.history).toHaveLength(1);
  });

  it("public tracking exposes no personal data or internal notes", async () => {
    await updateOrder(db, admin, id, parseAdminUpdate({ internalNotes: "Citizenship no. 99-01" }).data!);
    const t = await getPublicTracking(db, code);
    const s = JSON.stringify(t);
    for (const secret of ["Ram", "9812345678", "Passport", "Citizenship", "customer", "internal", "phone"]) expect(s).not.toContain(secret);
    expect(Object.keys(t!).sort()).toEqual(["completedAt", "createdAt", "estimatedCompletionAt", "history", "publicRemark", "service", "status", "trackingCode", "updatedAt"]);
  });

  it("rejects unknown or draft services on the public form", async () => {
    await expect(createPublicOrder(db, publicOrderInput.parse({ name: "Ram", phone: "9812345678", service: "not-a-service" }))).rejects.toBeInstanceOf(OrderError);
  });

  it("updates status with public remark and records history atomically", async () => {
    await changeStatus(db, admin, id, "documents_required", "Please send a clear photo of your citizenship.");
    await changeStatus(db, admin, id, "processing", null);
    await changeStatus(db, admin, id, "completed", "Ready for collection.");
    const t = await getPublicTracking(db, code);
    expect(t?.status).toBe("completed");
    expect(t?.publicRemark).toBe("Ready for collection.");
    expect(t?.completedAt).toBeTypeOf("number");
    expect(t?.history.map((h) => h.status)).toEqual(["received", "documents_required", "processing", "completed"]);
    const d = await getOrderDetail(db, admin, id);
    expect(d.history[0]).toMatchObject({ fromStatus: "processing", toStatus: "completed", changedBy: "Owner" });
  });

  it("does not overwrite fields that a PATCH leaves out", async () => {
    await updateOrder(db, admin, id, parseAdminUpdate({ estimatedCompletion: "2027-01-05" }).data!);
    const d = await getOrderDetail(db, admin, id);
    expect(d.order.internalNotes).toBe("Citizenship no. 99-01");
    expect(d.order.estimatedCompletionAt).toBe(Date.UTC(2027, 0, 5) / 1000);
  });

  it("admin creates orders, searches by code, name and phone, filters, and counts", async () => {
    const a = await createAdminOrder(db, adminCreateOrderInput.parse({ name: "Sita Sharma", phone: "+977 980-0000001", service: "europass-cv" }), admin);
    await createAdminOrder(db, adminCreateOrderInput.parse({ name: "Hari 100% Thapa", phone: "9800000002", service: "shram-swikriti" }), admin);
    const q = (x: Partial<{ q: string; status: string; service: string }>) => listOrders(db, admin, { q: "", status: "", service: "", page: 1, ...x });
    expect((await q({ q: a.trackingCode.slice(-6).toLowerCase() })).rows.map((r) => r.id)).toEqual([a.id]);
    expect((await q({ q: "sita" })).total).toBe(1);
    expect((await q({ q: "980-0000001" })).total).toBe(1);
    expect((await q({ q: "100%" })).total).toBe(1);
    expect((await q({ q: "%" })).total).toBe(1);
    expect((await q({ status: "completed" })).total).toBe(1);
    expect((await q({ service: "europass-cv" })).total).toBe(1);
    expect(await orderStats(db, admin)).toMatchObject({ total: 3, pending: 2, processing: 0, completed: 1 });
  });

  it("staff only see orders assigned to them", async () => {
    const mine = await createAdminOrder(db, adminCreateOrderInput.parse({ name: "Gita", phone: "9800000003", service: "custom-cv" }), staff);
    const l = await listOrders(db, staff, { q: "", status: "", service: "", page: 1 });
    expect(l.rows.map((r) => r.id)).toEqual([mine.id]);
    await expect(getOrderDetail(db, staff, id)).rejects.toMatchObject({ code: "not_found" });
    await expect(changeStatus(db, staff, id, "cancelled", null)).rejects.toMatchObject({ code: "not_found" });
  });

  it("enforces unique tracking codes in the database", async () => {
    const [c] = await db.select().from(schema.customers).limit(1);
    await expect(db.insert(schema.serviceOrders).values({ trackingCode: code, customerId: c.id, serviceSlug: "x", serviceNameEn: "x" })).rejects.toThrow();
  });
});

describe("admin auth on D1", () => {
  it("logs in, validates the session and logs out", async () => {
    const r = await login(db, "owner@example.com", "test-password-123", { ipHash: "h", userAgent: "t" });
    expect(r.ok).toBe(true);
    const token = r.ok ? r.token : "";
    expect(await sessionFromToken(db, token)).toMatchObject({ email: "owner@example.com", role: "admin" });
    const [row] = await db.select().from(schema.adminSessions).limit(1);
    expect(row.idHash).not.toBe(token);
    await logout(db, token);
    expect(await sessionFromToken(db, token)).toBeNull();
    expect(await sessionFromToken(db, "forged")).toBeNull();
  });

  it("locks the account after 5 wrong passwords", async () => {
    for (let i = 0; i < 4; i++) expect((await login(db, "staff@example.com", "nope", { ipHash: "h", userAgent: null })).reason).toBe("invalid");
    expect((await login(db, "staff@example.com", "nope", { ipHash: "h", userAgent: null })).reason).toBe("locked");
    expect((await login(db, "staff@example.com", "test-password-123", { ipHash: "h", userAgent: null })).reason).toBe("locked");
    expect((await login(db, "nobody@example.com", "x", { ipHash: "h", userAgent: null })).reason).toBe("invalid");
  });
});

describe("rate limiting on D1", () => {
  it("allows the limit and blocks the next request in the window", async () => {
    const t = 1_800_000_000;
    const res = [];
    for (let i = 0; i < 4; i++) res.push(await hit(db, "track:test", 3, 600, t));
    expect(res).toEqual([true, true, true, false]);
    expect(await hit(db, "track:test", 3, 600, t + 600)).toBe(true);
  });
});
