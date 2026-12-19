import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { ServiceCard } from "@/components/ServiceCard";
import { getCategories, getServices } from "@/lib/content";
import { getDictionary, hasLocale, href, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ne" ? "सेवाहरू" : "Services",
    description: "Government documentation, CV and career, and visa services from Nepal Online Sewa, Bharatpur, Chitwan.",
    alternates: { canonical: lang === "ne" ? "/ne/services" : "/services", languages: { en: "/services", ne: "/ne/services" } },
  };
}

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const [cats, all] = await Promise.all([getCategories(), getServices()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy-800">{d.services.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{d.services.intro}</p>
      <nav aria-label={d.services.category} className="mt-8 flex flex-wrap gap-2">
        {cats.map((c) => <a key={c.slug} href={`#${c.slug}`} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-navy-800 hover:border-purple-600">{t(c.name, lang)}</a>)}
      </nav>
      {cats.map((c) => (
        <section key={c.slug} id={c.slug} className="mt-14 scroll-mt-24">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-purple-100 p-2.5 text-purple-600"><Icon name={c.icon} /></span>
            <h2 className="font-display text-2xl font-semibold text-navy-800">{t(c.name, lang)}</h2>
          </div>
          <p className="mt-2 text-muted">{t(c.description, lang)}</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {all.filter((s) => s.category === c.slug).map((s) => <ServiceCard key={s.slug} s={s} lang={lang} href={href(lang, `/services/${s.slug}`)} detailsLabel={d.cta.details} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
