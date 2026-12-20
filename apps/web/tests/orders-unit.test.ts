import { describe, expect, it } from "vitest";
import { generateTrackingCode, hashPassword, verifyPassword } from "@/server/crypto";
import { TRACKING_CODE_RE, normalisePhone, normaliseTrackingCode, timeline } from "@/lib/orders";
import { adminCreateOrderInput, publicOrderInput, trackingCode } from "@/server/validation";

describe("tracking codes", () => {
  it("match NOS-YYYY-XXXXXXXX with the current year", () => {
    const c = generateTrackingCode(new Date("2026-12-20T10:00:00Z"));
    expect(c).toMatch(TRACKING_CODE_RE);
    expect(c.startsWith("NOS-2026-")).toBe(true);
  });
  it("do not repeat across 20,000 codes", () => {
    const s = new Set(Array.from({ length: 20_000 }, () => generateTrackingCode()));
    expect(s.size).toBe(20_000);
  });
  it("accept lower case, spaces and look-alike letters when typed", () => {
    expect(normaliseTrackingCode(" nos-2026-ab0cd1ef ")).toBe("NOS-2026-AB0CD1EF");
    expect(normaliseTrackingCode("NOS2026ABOCDIEF")).toBe("NOS-2026-AB0CD1EF");
    expect(trackingCode.safeParse("NOS-2026-ABCD").success).toBe(false);
    expect(trackingCode.safeParse("'; DROP TABLE x;--").success).toBe(false);
  });
});

describe("timeline", () => {
  const st = (s: Parameters<typeof timeline>[0], h: Parameters<typeof timeline>[1] = []) => timeline(s, h).map((x) => x.state).join(",");
  it("marks the current step", () => expect(st("verified")).toBe("done,done,current,todo,todo"));
  it("pauses the matching step", () => {
    expect(st("documents_required")).toBe("done,paused,todo,todo,todo");
    expect(st("on_hold")).toBe("done,done,done,paused,todo");
  });
  it("is all done when completed", () => expect(st("completed")).toBe("done,done,done,done,done"));
  it("keeps reached steps for cancelled orders", () => expect(st("cancelled", ["received", "pending_verification"])).toBe("done,done,todo,todo,todo"));
});

describe("input validation", () => {
  it("normalises Nepali mobile numbers", () => {
    expect(normalisePhone("981-234 5678")).toBe("9779812345678");
    expect(normalisePhone("+977 9812345678")).toBe("9779812345678");
  });
  it("cleans and validates the public order form", () => {
    const r = publicOrderInput.parse({ name: "  Ram\u0000 Bahadur ", phone: "9812345678", email: "RAM@Example.com", service: "europass-cv" });
    expect(r).toMatchObject({ name: "Ram Bahadur", phone: "9779812345678", email: "ram@example.com", message: null });
    expect(publicOrderInput.safeParse({ name: "R", phone: "12", service: "x" }).success).toBe(false);
    expect(publicOrderInput.safeParse({ name: "Ram", phone: "9812345678", service: "../etc" }).success).toBe(false);
    expect(publicOrderInput.safeParse({ name: "Ram", phone: "9812345678", service: "x", website: "spam" }).success).toBe(false);
  });
  it("turns a date input into unix seconds", () => {
    const r = adminCreateOrderInput.parse({ name: "Sita", phone: "9812345678", service: "x", estimatedCompletion: "2027-01-05" });
    expect(r.estimatedCompletion).toBe(Date.UTC(2027, 0, 5) / 1000);
  });
});

describe("passwords", () => {
  it("hash with a salt and verify", async () => {
    const h = await hashPassword("correct horse battery");
    expect(h).toMatch(/^pbkdf2-sha256\$100000\$/);
    expect(h).not.toBe(await hashPassword("correct horse battery"));
    expect(await verifyPassword("correct horse battery", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});
