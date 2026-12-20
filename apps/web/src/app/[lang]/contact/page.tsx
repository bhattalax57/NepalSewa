import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon, WhatsAppGlyph } from "@/components/Icon";
import { siteSettings, whatsappLink } from "@/content/settings";
import { getDictionary, hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ne" ? "सम्पर्क" : "Contact",
    description: `Contact Nepal Online Sewa at ${siteSettings.address.en}. Phone and WhatsApp ${siteSettings.phoneDisplay}.`,
    alternates: { canonical: lang === "ne" ? "/ne/contact" : "/contact", languages: { en: "/contact", ne: "/ne/contact" } },
  };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const s = siteSettings;
  const rows = [
    { icon: "phone", label: d.contact.phone, value: s.phoneDisplay, href: `tel:${s.phoneE164}` },
    { icon: "mail", label: d.contact.email, value: s.email, href: `mailto:${s.email}` },
    { icon: "pin", label: d.contact.address, value: s.address[lang], href: s.mapsUrl },
    { icon: "clock", label: d.contact.hours, value: s.businessHours[lang] },
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy-800">{d.contact.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{d.contact.intro}</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div>
          <dl className="space-y-5">
            {rows.map((r) => (
              <div key={r.label} className="flex gap-4">
                <span className="rounded-xl bg-purple-100 p-3 text-purple-600"><Icon name={r.icon} /></span>
                <div>
                  <dt className="text-sm font-semibold text-navy-800">{r.label}</dt>
                  <dd className="text-muted">{r.href ? <a href={r.href} className="hover:text-purple-600" {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{r.value}</a> : r.value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={whatsappLink()} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3 font-semibold text-white hover:bg-[#1da851]"><WhatsAppGlyph /> {d.cta.whatsapp}</a>
            <a href={`mailto:${s.email}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 font-semibold text-navy-800 hover:border-purple-600"><Icon name="mail" /> {d.cta.email}</a>
          </div>
          <h2 className="mt-12 font-display text-xl font-semibold text-navy-800">{d.contact.directions}</h2>
          <ul className="mt-4 space-y-2 text-muted">
            {[...s.officeFeatures[lang], ...s.directions[lang]].map((x) => <li key={x} className="flex gap-2"><Icon name="check" className="mt-0.5 h-5 w-5 text-purple-600" />{x}</li>)}
          </ul>
        </div>
        <div>
          <h2 className="sr-only">{d.contact.office}</h2>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200">
            <iframe title={d.contact.office} className="h-full w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1487669.5291291024!2d83.35594132326636!3d27.923957568672215!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3994fb0064538fb1%3A0x7489329489ae52f1!2sNepal%20Online%20Sewa%20Pvt.Ltd.!5e1!3m2!1sen!2snp!4v1797786368401!5m2!1sen!2snp" />
          </div>
          <a href={s.mapsUrl} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-purple-600">{d.cta.maps} <Icon name="arrow" className="h-4 w-4" /></a>
        </div>
      </div>
    </div>
  );
}
