/**
 * Business settings migrated from the live site (audited 2026-12-19).
 * In production these come from the `settings` table and are editable in /admin.
 * Items flagged `unconfirmed` must be verified by the owner before launch.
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
  phoneDisplay: "+977 976-9389857",
  phoneE164: "+9779769389857",
  whatsappNumber: "9779769389857",
  email: "digitalnepalsewa@gmail.com",
  address: { en: "Bharatpur-10, Chitwan, Nepal", ne: "भरतपुर-१०, चितवन, नेपाल" },
  businessHours: { en: "Sunday–Friday: 9:00 AM – 6:00 PM", ne: "आइतबार–शुक्रबार: बिहान ९:०० – बेलुका ६:००", unconfirmed: true },
  mapsUrl: "https://maps.app.goo.gl/SPnQDBZiDtnTm7F26",
  introVideoId: "vMoAnoIVxOY",
  social: {
    facebook: "https://www.facebook.com/digitalnepalsewa",
    instagram: "https://www.instagram.com/nepalonlinesewa",
    youtube: "https://www.youtube.com/@DigitalNepalMedia",
  },
  officeFeatures: {
    en: ["Free Wi-Fi available", "Parking space available"],
    ne: ["निःशुल्क वाइफाइ उपलब्ध", "पार्किङ सुविधा उपलब्ध"],
  },
  directions: {
    en: [
      "Local buses available from Bharatpur Bus Park",
      "Taxis available throughout Bharatpur",
      "Bike parking available in front of office",
      "Ample parking space for cars",
    ],
    ne: [
      "भरतपुर बसपार्कबाट स्थानीय बस उपलब्ध",
      "भरतपुरभरि ट्याक्सी उपलब्ध",
      "कार्यालय अगाडि मोटरसाइकल पार्किङ",
      "कारका लागि पर्याप्त पार्किङ",
    ],
  },
} as const;

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${siteSettings.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
