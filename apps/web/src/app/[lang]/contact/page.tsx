import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon, WhatsAppGlyph } from "@/components/Icon";
import { siteSettings, whatsappLink } from "@/content/settings";
import { getDictionary, hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ne" ? "सम्पर्क" : "Contact",
    description: `Contact Nepal Online Sewa at ${siteSettings.address.en}. Phone ${siteSettings.phoneDisplay}, WhatsApp ${siteSettings.whatsappDisplay}.`,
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
    { icon: "chat", label: d.contact.whatsapp, value: s.whatsappDisplay, href: whatsappLink() },
    { icon: "pin", label: d.contact.address, value: s.address[lang] },
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy-800">{d.contact.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{d.contact.intro}</p>
      <div className="mt-10 max-w-2xl">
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
          <a href={`tel:${s.phoneE164}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 font-semibold text-navy-800 hover:border-purple-600"><Icon name="phone" /> {d.cta.call}</a>
        </div>
      </div>
    </div>
  );
}
