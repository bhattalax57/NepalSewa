import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteSettings } from "@/content/settings";
import { getCategories } from "@/lib/content";
import { getDictionary, hasLocale, href, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ne" ? "हाम्रो बारेमा" : "About us",
    description: "About Nepal Online Sewa Pvt. Ltd., a digital service platform in Bharatpur, Chitwan.",
    alternates: { canonical: lang === "ne" ? "/ne/about" : "/about", languages: { en: "/about", ne: "/ne/about" } },
  };
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [d, cats] = await Promise.all([getDictionary(lang), getCategories()]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy-800">{d.about.title}</h1>
      <p className="mt-5 text-lg text-muted">{d.about.intro}</p>
      <p lang="ne" className="mt-6 font-display text-2xl font-semibold text-magenta-600">{siteSettings.logoSlogan}</p>
      <p className="mt-1 text-navy-800">{siteSettings.marketingTagline}</p>
      <h2 className="mt-12 font-display text-2xl font-semibold text-navy-800">{d.nav.services}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {cats.map((c) => <li key={c.slug}><Link href={`${href(lang, "/services")}#${c.slug}`} className="block rounded-xl border border-slate-200 p-4 hover:border-purple-600"><span className="font-semibold text-navy-800">{t(c.name, lang)}</span><span className="mt-1 block text-sm text-muted">{t(c.description, lang)}</span></Link></li>)}
      </ul>
      <h2 className="mt-12 font-display text-2xl font-semibold text-navy-800">{d.contact.office}</h2>
      <p className="mt-3 text-muted">{siteSettings.companyName}, {siteSettings.address[lang]}</p>
    </div>
  );
}
