import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { siteSettings, whatsappLink } from "@/content/settings";

/**
 * Owner instruction (2026-12-19): only confirmed contact details may be published.
 * These tests fail if an unconfirmed item comes back.
 */
const FORBIDDEN = [
  /digitalnepalsewa@gmail\.com/i,
  /mailto:/i,
  /google\.com\/maps/i,
  /maps\.app\.goo\.gl/i,
  /9:00\s*AM/i,
  /Sunday.{0,3}Friday/i,
  /आइतबार.{0,3}शुक्रबार/,
  /Wi-?Fi/i,
  /parking/i,
  /Bus Park/i,
  /Taxis? available/i,
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("published contact details", () => {
  it("shows the confirmed phone and WhatsApp numbers", () => {
    expect(siteSettings.phoneE164).toBe("+9779865505359");
    expect(siteSettings.whatsappNumber).toBe("9779769389857");
    expect(whatsappLink()).toBe("https://wa.me/9779769389857");
  });

  it("has no email, business hours, map link, facilities or directions in settings", () => {
    const keys = Object.keys(siteSettings);
    for (const k of ["email", "businessHours", "mapsUrl", "officeFeatures", "directions"]) expect(keys).not.toContain(k);
  });

  it("no page source or dictionary contains an unconfirmed item", () => {
    const src = files(join(__dirname, "..", "src")).filter((f) => /\.(tsx?|json)$/.test(f) && !f.includes(`${join("src", "db")}`));
    for (const f of src) {
      const text = readFileSync(f, "utf8");
      for (const re of FORBIDDEN) expect(`${f}: ${re.test(text) ? re : "ok"}`).toBe(`${f}: ok`);
    }
  });
});
