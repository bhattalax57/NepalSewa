import type { Metadata } from "next";
import { Inter, Poppins, Noto_Sans_Devanagari } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { siteSettings } from "@/content/settings";
import { getServices } from "@/lib/content";
import { getDictionary, hasLocale, href, locales, t } from "@/lib/i18n";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600"], variable: "--font-devanagari", display: "swap" });

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

export const metadata: Metadata = {
  metadataBase: new URL(siteSettings.siteUrl),
  title: { default: `${siteSettings.shortName} | ${siteSettings.siteTagline}`, template: `%s | ${siteSettings.shortName}` },
  description: "Police clearance, Shram Swikriti, Europass CV, visa documentation, PAN, NID and passport assistance from Bharatpur, Chitwan.",
  icons: { icon: "/brand/logo.jpg", apple: "/brand/logo.jpg" },
  openGraph: { siteName: siteSettings.shortName, type: "website", images: ["/brand/logo.jpg"] },
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const top = await getServices({ popular: true });
  const nav = [
    { label: d.nav.home, href: href(lang, "/") },
    { label: d.nav.services, href: href(lang, "/services") },
    { label: d.nav.track, href: href(lang, "/track-order") },
    { label: d.nav.about, href: href(lang, "/about") },
    { label: d.nav.contact, href: href(lang, "/contact") },
  ];
  return (
    <html lang={lang} className={`${inter.variable} ${poppins.variable} ${devanagari.variable} antialiased`}>
      <body className={`flex min-h-screen flex-col ${lang === "ne" ? "[font-family:var(--font-devanagari),var(--font-inter),sans-serif]" : "font-sans"}`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        <Header items={nav} lang={lang} langLabel={d.nav.language} menuLabel={d.nav.menu} />
        <main id="main" className="flex-1">{children}</main>
        <Footer
          lang={lang}
          quick={nav}
          top={top.map((s) => ({ label: t(s.name, lang), href: href(lang, `/services/${s.slug}`) }))}
          labels={{ quick: d.footer.quick, top: d.footer.top, rights: d.footer.rights, follow: d.contact.follow }}
        />
        <WhatsAppFab label={d.cta.whatsapp} />
      </body>
    </html>
  );
}
