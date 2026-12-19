import "server-only";
import type { Locale, Bilingual } from "@/content/catalogue";

export const locales = ["en", "ne"] as const;
export const defaultLocale: Locale = "en";

const dictionaries = {
  en: () => import("@/dictionaries/en.json").then((m) => m.default),
  ne: () => import("@/dictionaries/ne.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;

export const hasLocale = (l: string): l is Locale => l in dictionaries;
export const getDictionary = (l: Locale): Promise<Dictionary> => dictionaries[l]();

/** Pick the right language, falling back to English when no reviewed translation exists. */
export const t = (b: Bilingual | undefined, l: Locale) => (b ? (l === "ne" && b.ne) || b.en : "");

/** English lives at the root (/services), Nepali under /ne (/ne/services). */
export const href = (l: Locale, path: string) => (l === "en" ? path : `/ne${path === "/" ? "" : path}`);
