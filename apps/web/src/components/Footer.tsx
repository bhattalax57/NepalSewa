import Link from "next/link";
import { siteSettings, whatsappLink } from "@/content/settings";
import type { Locale } from "@/content/catalogue";
import { Logo } from "./Logo";

type L = { label: string; href: string };

export function Footer({ lang, quick, top, labels }: { lang: Locale; quick: L[]; top: L[]; labels: { quick: string; top: string; rights: string; follow: string } }) {
  const s = siteSettings;
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto bg-navy-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="inline-block rounded-xl bg-white p-2"><Logo size={48} showSlogan /></div>
          <p className="mt-4 max-w-md text-sm">{s.marketingTagline}</p>
          <address className="mt-4 space-y-1 text-sm not-italic">
            <div>{s.address[lang]}</div>
            <div><a className="hover:text-white" href={`tel:${s.phoneE164}`}>{lang === "ne" ? "फोन" : "Phone"} {s.phoneDisplay}</a></div>
            <div><a className="hover:text-white" href={whatsappLink()} target="_blank" rel="noopener">WhatsApp {s.whatsappDisplay}</a></div>
          </address>
        </div>
        <nav aria-label={labels.quick}>
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-white">{labels.quick}</h2>
          <ul className="mt-4 space-y-2 text-sm">{quick.map((l) => <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>)}</ul>
        </nav>
        <nav aria-label={labels.top}>
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-white">{labels.top}</h2>
          <ul className="mt-4 space-y-2 text-sm">{top.map((l) => <li key={l.href}><Link className="hover:text-white" href={l.href}>{l.label}</Link></li>)}</ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} {s.companyName}. {labels.rights}</p>
          <p className="flex gap-4" aria-label={labels.follow}>
            <a className="hover:text-white" href={s.social.facebook} rel="noopener" target="_blank">Facebook</a>
            <a className="hover:text-white" href={s.social.instagram} rel="noopener" target="_blank">Instagram</a>
            <a className="hover:text-white" href={s.social.youtube} rel="noopener" target="_blank">YouTube</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
