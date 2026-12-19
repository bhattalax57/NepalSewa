import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, WhatsAppGlyph } from "@/components/Icon";
import { ServiceCard } from "@/components/ServiceCard";
import { siteSettings, whatsappLink } from "@/content/settings";
import { getCategories, getServices } from "@/lib/content";
import { getDictionary, hasLocale, href, t } from "@/lib/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const [cats, featured, all] = await Promise.all([getCategories(), getServices({ featured: true }), getServices()]);
  const counts = Object.fromEntries(cats.map((c) => [c.slug, all.filter((s) => s.category === c.slug).length]));

  return (
    <>
      {/* id="home" keeps old #home links working */}
      <section id="home" className="relative overflow-hidden bg-navy-900 text-white">
        <div aria-hidden className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-purple-600/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-magenta-500/25 blur-3xl" />
        <div aria-hidden className="absolute bottom-0 right-10 h-48 w-48 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
          <p className="inline-block rounded-full border border-white/20 px-4 py-1 text-sm text-cyan-100">{siteSettings.marketingTagline}</p>
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-5xl">{d.home.heroTitle}</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-200">{d.home.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={href(lang, "/services")} className="rounded-xl bg-magenta-500 px-6 py-3 font-semibold text-white hover:bg-magenta-600">{d.cta.explore}</Link>
            <a href={whatsappLink()} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-navy-800 hover:bg-cyan-100">
              <WhatsAppGlyph className="h-5 w-5 text-[#1da851]" /> {d.cta.whatsapp}
            </a>
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-navy-800">{d.home.categoriesTitle}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cats.map((c) => (
            <Link key={c.slug} href={`${href(lang, "/services")}#${c.slug}`} className="flex items-start gap-4 rounded-2xl border border-slate-200 p-5 hover:border-purple-600 hover:bg-purple-100/40">
              <span className="rounded-xl bg-purple-100 p-3 text-purple-600"><Icon name={c.icon} /></span>
              <span>
                <span className="block font-semibold text-navy-800">{t(c.name, lang)}</span>
                <span className="mt-1 block text-sm text-muted">{counts[c.slug]} {lang === "ne" ? "सेवा" : counts[c.slug] === 1 ? "service" : "services"}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-navy-800">{d.home.featuredTitle}</h2>
          <p className="mt-2 max-w-2xl text-muted">{d.home.featuredText}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => <ServiceCard key={s.slug} s={s} lang={lang} href={href(lang, `/services/${s.slug}`)} detailsLabel={d.cta.details} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-navy-800">{d.home.howTitle}</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {d.home.how.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-slate-200 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-magenta-500 font-bold text-white">{i + 1}</span>
              <h3 className="mt-4 font-semibold text-navy-800">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-navy-900 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-bold">{d.home.whyTitle}</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2">
              {d.home.why.map((w) => (
                <li key={w.title}>
                  <span className="inline-flex rounded-lg bg-cyan-400/20 p-2 text-cyan-400"><Icon name="check" /></span>
                  <h3 className="mt-3 font-semibold">{w.title}</h3>
                  <p className="mt-1 text-sm text-slate-300">{w.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold">{d.home.videoTitle}</h2>
            <p className="mt-2 text-slate-300">{d.home.videoText}</p>
            <div className="mt-6 aspect-video overflow-hidden rounded-2xl bg-black">
              <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${siteSettings.introVideoId}`} title={d.home.videoTitle} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-purple-600 to-magenta-500 p-8 text-white md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{d.contact.title}</h2>
            <p className="mt-2 text-purple-100">{d.contact.phone} {siteSettings.phoneDisplay} · {d.contact.whatsapp} {siteSettings.whatsappDisplay}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={whatsappLink()} target="_blank" rel="noopener" className="rounded-xl bg-white px-6 py-3 font-semibold text-navy-800">{d.cta.whatsapp}</a>
            <Link href={href(lang, "/contact")} className="rounded-xl border border-white/60 px-6 py-3 font-semibold">{d.nav.contact}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
