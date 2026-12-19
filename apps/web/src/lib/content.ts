import "server-only";
import { categories, services, type Service } from "@/content/catalogue";

/**
 * Content access layer. Today it reads the migrated seed catalogue; in Phase 4 the
 * same functions read from D1 so the admin panel can change content without code.
 * Only published services are ever returned to public pages.
 */
const published = () => services.filter((s) => s.status === "published");

export async function getCategories() {
  const live = new Set(published().map((s) => s.category));
  return categories.filter((c) => live.has(c.slug));
}

export async function getServices(opts: { category?: string; featured?: boolean; popular?: boolean } = {}) {
  return published().filter(
    (s) =>
      (!opts.category || s.category === opts.category) &&
      (!opts.featured || s.featured) &&
      (!opts.popular || s.popular),
  );
}

export async function getService(slug: string): Promise<Service | undefined> {
  return published().find((s) => s.slug === slug);
}

export async function getRelated(s: Service) {
  const all = published();
  return (s.related ?? []).map((r) => all.find((x) => x.slug === r)).filter((x): x is Service => !!x);
}

export const getCategory = async (slug: string) => categories.find((c) => c.slug === slug);
