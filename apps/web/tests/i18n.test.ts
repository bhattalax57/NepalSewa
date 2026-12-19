import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { href, t, hasLocale } from "@/lib/i18n";

describe("i18n helpers", () => {
  it("keeps English at the root and Nepali under /ne", () => {
    expect(href("en", "/services")).toBe("/services");
    expect(href("ne", "/services")).toBe("/ne/services");
    expect(href("ne", "/")).toBe("/ne");
  });
  it("falls back to English when no Nepali text exists", () => {
    expect(t({ en: "Cover Letter" }, "ne")).toBe("Cover Letter");
    expect(t({ en: "Cover Letter", ne: "कभर लेटर" }, "ne")).toBe("कभर लेटर");
  });
  it("rejects unknown locales", () => {
    expect(hasLocale("fr")).toBe(false);
  });
});
