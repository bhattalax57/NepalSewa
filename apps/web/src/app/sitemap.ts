import type { MetadataRoute } from "next";
import { siteSettings } from "@/content/settings";
import { getServices } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteSettings.siteUrl;
  const paths = ["/", "/services", "/about", "/contact", "/order", "/track-order", ...(await getServices()).map((s) => `/services/${s.slug}`)];
  return paths.map((p) => ({
    url: `${base}${p === "/" ? "" : p}`,
    alternates: { languages: { en: `${base}${p === "/" ? "" : p}`, ne: `${base}/ne${p === "/" ? "" : p}` } },
  }));
}
