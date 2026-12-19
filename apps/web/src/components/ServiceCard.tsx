import Link from "next/link";
import type { Locale, Service } from "@/content/catalogue";
import { Icon } from "./Icon";

export function ServiceCard({ s, lang, href, detailsLabel, categoryName }: { s: Service; lang: Locale; href: string; detailsLabel: string; categoryName?: string }) {
  const name = (lang === "ne" && s.name.ne) || s.name.en;
  const summary = (lang === "ne" && s.summary.ne) || s.summary.en;
  return (
    <Link href={href} className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-purple-600 hover:shadow-lg">
      {categoryName && <span className="text-xs font-semibold uppercase tracking-wide text-magenta-600">{categoryName}</span>}
      <h3 className="mt-2 font-display text-lg font-semibold text-navy-800">{name}</h3>
      <p className="mt-2 flex-1 text-sm text-muted">{summary}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-purple-600">
        {detailsLabel} <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
