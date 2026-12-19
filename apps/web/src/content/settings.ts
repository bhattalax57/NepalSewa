/**
 * Business settings migrated from the live site (audited 2026-12-19).
 * In production these come from the `settings` table and are editable in /admin.
 * Only owner-confirmed details are published (owner instruction, 2026-12-19).
 * Not published until confirmed: email (info@nepalonlinesewa.com.np pending mailbox
 * verification), business hours, map location, registration/PAN numbers, reviews, prices.
 */
export const siteSettings = {
  companyName: "Nepal Online Sewa Pvt. Ltd.",
  shortName: "Nepal Online Sewa",
  siteUrl: "https://www.nepalonlinesewa.com.np",
  /** Tagline shown on the live site. */
  siteTagline: "Trusted Digital Service Platform in Nepal",
  /** Marketing tagline (kept separate from the logo slogan). */
  marketingTagline: "Hassle-Free Documentation, Anytime, Anywhere.",
  /** Official Nepali slogan that belongs with the logo. */
  logoSlogan: "जे चाहिन्छ, घरमै पाइन्छ!",
  /** Phone calls (owner confirmed 2026-12-19). */
  phoneDisplay: "+977 986-5505359",
  phoneE164: "+9779865505359",
  /** WhatsApp (owner confirmed 2026-12-19). */
  whatsappDisplay: "+977 976-9389857",
  whatsappNumber: "9779769389857",
  address: { en: "Bharatpur-10, Chitwan", ne: "भरतपुर-१०, चितवन" },
  introVideoId: "vMoAnoIVxOY",
  social: {
    facebook: "https://www.facebook.com/digitalnepalsewa",
    instagram: "https://www.instagram.com/nepalonlinesewa",
    youtube: "https://www.youtube.com/@DigitalNepalMedia",
  },
} as const;

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${siteSettings.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
