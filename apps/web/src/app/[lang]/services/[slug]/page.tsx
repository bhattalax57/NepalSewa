import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, WhatsAppGlyph } from "@/components/Icon";
import { ServiceCard } from "@/components/ServiceCard";
import { siteSettings, whatsappLink } from "@/content/settings";
import { getCategory, getRelated, getService, getServices } from "@/lib/content";
import { getDictionary, hasLocale, href, locales, t } from "@/lib/i18n";

export const dynamicParams = false;

export async function generateStaticParams() {
  const all = await getServices();
  return locales.flatMap((lang) => all.map((s) => ({ lang, slug: s.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const s = await getService(slug);
  if (!s || !hasLocale(lang)) return {};
  return {
    title: t(s.name, lang),
    description: t(s.summary, lang),
    alternates: { canonical: href(lang, `/services/${slug}`), languages: { en: `/services/${slug}`, ne: `/ne/services/${slug}` } },
  };
}

export default async function ServicePage({ params }: PageProps<"/[lang]/services/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const s = await getService(slug);
  if (!s) notFound();
  const [d, cat, related] = await Promise.all([getDictionary(lang), getCategory(s.category), getRelated(s)]);
  const name = t(s.name, lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name.en,
    description: s.summary.en,
    serviceType: cat?.name.en,
    areaServed: { "@type": "Country", name: "Nepal" },
    provider: { "@type": "LocalBusiness", name: siteSettings.companyName, telephone: siteSettings.phoneE164, address: siteSettings.address.en, url: siteSettings.siteUrl },
  };

  return (
    <article className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li><Link href={href(lang, "/")} className="hover:text-purple-600">{d.nav.home}</Link> /</li>
          <li><Link href={href(lang, "/services")} className="hover:text-purple-600">{d.nav.services}</Link> /</li>
          {cat && <li><Link href={`${href(lang, "/services")}#${cat.slug}`} className="hover:text-purple-600">{t(cat.name, lang)}</Link> /</li>}
          <li aria-current="page" className="text-navy-800">{name}</li>
        </ol>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h1 className="font-display text-4xl font-bold text-navy-800">{name}</h1>
          <p className="mt-4 text-lg text-muted">{t(s.summary, lang)}</p>

          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-navy-800">{d.services.documents}</h2>
            {s.requiredDocuments?.length ? (
              <ul className="mt-4 space-y-2">{s.requiredDocuments.map((doc) => <li key={doc.en} className="flex gap-2"><Icon name="check" className="mt-0.5 h-5 w-5 text-purple-600" />{t(doc, lang)}</li>)}</ul>
            ) : (
              <p className="mt-3 text-muted">{d.services.documentsPending}</p>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-navy-800">{d.services.process}</h2>
            <ol className="mt-4 space-y-4">
              {d.home.how.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-100 font-semibold text-purple-600">{i + 1}</span>
                  <span><span className="block font-semibold text-navy-800">{step.title}</span><span className="text-sm text-muted">{step.text}</span></span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-navy-800">{d.services.pricing}</h2>
          <p className="mt-2 text-sm text-muted">{d.services.priceOnRequest}</p>
          {s.processingTime && (<><h3 className="mt-5 text-sm font-semibold text-navy-800">{d.services.processingTime}</h3><p className="text-sm text-muted">{t(s.processingTime, lang)}</p></>)}
          <a href={whatsappLink(s.whatsappText)} target="_blank" rel="noopener" className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white hover:bg-[#1da851]">
            <WhatsAppGlyph /> {d.cta.getService}
          </a>
          <Link href={`${href(lang, "/order")}?service=${s.slug}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700">
            {d.cta.orderOnline}
          </Link>
          <a href={`tel:${siteSettings.phoneE164}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-navy-800 hover:border-purple-600">
            <Icon name="phone" /> {d.cta.call}
          </a>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-semibold text-navy-800">{d.services.related}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ServiceCard key={r.slug} s={r} lang={lang} href={href(lang, `/services/${r.slug}`)} detailsLabel={d.cta.details} />)}
          </div>
        </section>
      )}
    </article>
  );
}
