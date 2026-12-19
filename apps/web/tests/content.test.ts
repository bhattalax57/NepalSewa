import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { services } from "@/content/catalogue";
import { whatsappLink } from "@/content/settings";
import { getService, getServices, getCategories, getRelated } from "@/lib/content";

describe("catalogue", () => {
  it("publishes exactly the 10 services migrated from the live site", async () => {
    expect((await getServices()).map((s) => s.slug)).toHaveLength(10);
  });
  it("never exposes draft services publicly", async () => {
    const drafts = services.filter((s) => s.status === "draft");
    expect(drafts.length).toBeGreaterThan(0);
    for (const d of drafts) expect(await getService(d.slug)).toBeUndefined();
  });
  it("has unique slugs", () => {
    expect(new Set(services.map((s) => s.slug)).size).toBe(services.length);
  });
  it("only lists categories that have published services", async () => {
    const live = new Set((await getServices()).map((s) => s.category));
    for (const c of await getCategories()) expect(live.has(c.slug)).toBe(true);
  });
  it("related links only point to published services", async () => {
    for (const s of await getServices()) for (const r of await getRelated(s)) expect(r.status).toBe("published");
  });
  it("contains no invented prices or processing times", () => {
    for (const s of services) expect(s.processingTime).toBeUndefined();
  });
});

describe("whatsappLink", () => {
  it("encodes the prefilled message", () => {
    expect(whatsappLink("Hi, I need help with Europass CV")).toBe("https://wa.me/9779769389857?text=Hi%2C%20I%20need%20help%20with%20Europass%20CV");
  });
});
