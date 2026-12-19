"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

type Item = { label: string; href: string };

export function Header({ items, lang, langLabel, menuLabel }: { items: Item[]; lang: "en" | "ne"; langLabel: string; menuLabel: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const langHref = lang === "en" ? `/ne${pathname === "/" ? "" : pathname}` : pathname.replace(/^\/ne(?=\/|$)/, "") || "/";
  const isActive = (h: string) => (h === "/" || h === "/ne" ? pathname === h : pathname.startsWith(h));
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href={items[0]?.href ?? "/"} aria-label="Nepal Online Sewa home" onClick={() => setOpen(false)}>
          <Logo size={44} showSlogan />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {items.map((i) => (
            <Link key={i.href} href={i.href} aria-current={isActive(i.href) ? "page" : undefined}
              className="rounded-lg px-3 py-2 text-sm font-medium text-navy-800 hover:bg-purple-100 aria-[current=page]:text-purple-600">
              {i.label}
            </Link>
          ))}
          <Link href={langHref} className="ml-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-navy-800 hover:border-purple-600">{langLabel}</Link>
        </nav>
        <button type="button" className="rounded-lg p-2 text-navy-800 md:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">{menuLabel}</span>
          <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {items.map((i) => (
            <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-medium text-navy-800 hover:bg-purple-100">{i.label}</Link>
          ))}
          <Link href={langHref} onClick={() => setOpen(false)} className="mt-2 block rounded-lg border border-slate-300 px-3 py-3 text-center font-medium text-navy-800">{langLabel}</Link>
        </nav>
      )}
    </header>
  );
}
