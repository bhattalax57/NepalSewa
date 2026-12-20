import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TrackOrder } from "@/components/TrackOrder";
import { whatsappLink } from "@/content/settings";
import { getDictionary, hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/track-order">): Promise<Metadata> {
  const { lang } = await params;
  const ne = lang === "ne";
  return {
    title: ne ? "अर्डर ट्र्याक गर्नुहोस्" : "Track your order",
    description: "Check the progress of your Nepal Online Sewa service order with your tracking code.",
    alternates: { canonical: ne ? "/ne/track-order" : "/track-order", languages: { en: "/track-order", ne: "/ne/track-order" } },
  };
}

export default async function TrackOrderPage({ params }: PageProps<"/[lang]/track-order">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  return (
    <div className="bg-[#fff6dc]">
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h1 className="font-display text-4xl font-bold text-navy-800 sm:text-5xl">{d.track.title}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">{d.track.intro}</p>
        <div className="mt-8">
          <Suspense><TrackOrder d={d.track} lang={lang} whatsapp={whatsappLink()} /></Suspense>
        </div>
      </div>
    </div>
  );
}
