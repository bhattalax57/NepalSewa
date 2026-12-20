import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderForm } from "@/components/OrderForm";
import { whatsappLink } from "@/content/settings";
import { getServices } from "@/lib/content";
import { getDictionary, hasLocale, href, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/order">): Promise<Metadata> {
  const { lang } = await params;
  const ne = lang === "ne";
  return {
    title: ne ? "सेवा अर्डर गर्नुहोस्" : "Order a service",
    description: "Order a Nepal Online Sewa service online and get a tracking code straight away.",
    alternates: { canonical: ne ? "/ne/order" : "/order", languages: { en: "/order", ne: "/ne/order" } },
  };
}

export default async function OrderPage({ params }: PageProps<"/[lang]/order">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [d, services] = await Promise.all([getDictionary(lang), getServices()]);
  return (
    <div className="bg-[#fff6dc]">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="font-display text-4xl font-bold text-navy-800 sm:text-5xl">{d.order.title}</h1>
        <p className="mt-3 text-lg text-muted">{d.order.intro}</p>
        <div className="mt-8">
          <Suspense><OrderForm d={d.order} services={services.map((s) => ({ slug: s.slug, label: t(s.name, lang) }))} trackHref={href(lang, "/track-order")} whatsapp={whatsappLink()} /></Suspense>
        </div>
      </div>
    </div>
  );
}
