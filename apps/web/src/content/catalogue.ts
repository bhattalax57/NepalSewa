/**
 * Seed catalogue migrated from https://www.nepalonlinesewa.com.np/ (audited 2026-12-19)
 * plus the service list from the project brief.
 *
 * - `status: "published"` = listed on the live site today (10 services).
 * - `status: "draft"` = from the brief, awaiting owner confirmation; never shown publicly.
 * - No prices, processing times, document lists or eligibility rules are included:
 *   those must be entered and verified by the owner in the admin panel.
 */
export type Locale = "en" | "ne";
export type Bilingual = { en: string; ne?: string };

export interface Category {
  slug: string;
  name: Bilingual;
  description: Bilingual;
  icon: string;
}

export interface Service {
  slug: string;
  category: string;
  name: Bilingual;
  summary: Bilingual;
  /** Text prefilled in the WhatsApp chat, copied from the live site where present. */
  whatsappText: string;
  status: "published" | "draft";
  featured?: boolean;
  popular?: boolean;
  /** Owner-verified details. Empty until confirmed. */
  requiredDocuments?: Bilingual[];
  processingTime?: Bilingual;
  related?: string[];
}

export const categories: Category[] = [
  {
    slug: "government-documentation",
    name: { en: "Government & Documentation", ne: "सरकारी तथा कागजात सेवा" },
    description: {
      en: "Police reports, labour approval, PAN, NID and passport assistance.",
      ne: "प्रहरी प्रतिवेदन, श्रम स्वीकृति, प्यान, राष्ट्रिय परिचयपत्र र राहदानी सहयोग।",
    },
    icon: "landmark",
  },
  {
    slug: "cv-career",
    name: { en: "CV & Career", ne: "सीभी तथा करियर" },
    description: {
      en: "Europass and custom CVs, cover letters and job application support.",
      ne: "युरोपास तथा अनुकूल सीभी, कभर लेटर र जागिर आवेदन सहयोग।",
    },
    icon: "briefcase",
  },
  {
    slug: "visa-foreign-documentation",
    name: { en: "Visa & Foreign Documentation", ne: "भिसा तथा विदेश सम्बन्धी कागजात" },
    description: {
      en: "Visa appointment booking, visa documentation and attestation assistance.",
      ne: "भिसा मिति बुकिङ, भिसा कागजात र प्रमाणीकरण सहयोग।",
    },
    icon: "globe",
  },
  {
    slug: "share-market",
    name: { en: "Demat, Broker & Share Market", ne: "डिम्याट, ब्रोकर तथा सेयर बजार" },
    description: {
      en: "Help with Demat, Mero Share, broker and TMS setup through authorised providers.",
      ne: "अधिकृत संस्थामार्फत डिम्याट, मेरो सेयर, ब्रोकर र TMS सेटअप सहयोग।",
    },
    icon: "chart",
  },
  {
    slug: "japan-korea",
    name: { en: "Japan & Korea", ne: "जापान तथा कोरिया" },
    description: {
      en: "Exam and appointment booking assistance for Japan and Korea.",
      ne: "जापान र कोरियाका लागि परीक्षा तथा अपोइन्टमेन्ट बुकिङ सहयोग।",
    },
    icon: "flag",
  },
  {
    slug: "travel-ticketing",
    name: { en: "Travel & Ticketing", ne: "यात्रा तथा टिकट" },
    description: {
      en: "Air and train tickets, visit visas and tour packages.",
      ne: "हवाई तथा रेल टिकट, भ्रमण भिसा र टुर प्याकेज।",
    },
    icon: "plane",
  },
  {
    slug: "insurance-finance",
    name: { en: "Insurance & Financial Assistance", ne: "बीमा तथा वित्तीय सहयोग" },
    description: {
      en: "Insurance and payment-related assistance.",
      ne: "बीमा तथा भुक्तानी सम्बन्धी सहयोग।",
    },
    icon: "shield",
  },
  {
    slug: "other",
    name: { en: "Other Services", ne: "अन्य सेवा" },
    description: {
      en: "Additional documentation and verification services.",
      ne: "थप कागजात तथा प्रमाणीकरण सेवा।",
    },
    icon: "dots",
  },
];

const wa = (s: string) => `Hi, I need help with ${s}`;

export const services: Service[] = [
  // ---------- live on the current website (migrated) ----------
  {
    slug: "police-clearance",
    category: "government-documentation",
    name: { en: "Police Clearance Report", ne: "प्रहरी प्रतिवेदन" },
    summary: {
      en: "Police clearance certificate with consular stamp for official and immigration purposes.",
    },
    whatsappText: wa("Police Clearance Report"),
    status: "published",
    featured: true,
    popular: true,
    related: ["shram-swikriti", "visa-documentation"],
  },
  {
    slug: "shram-swikriti",
    category: "government-documentation",
    name: { en: "Labour Approval (Shram Swikriti)", ne: "श्रम स्वीकृति" },
    summary: {
      en: "Shram Swikriti (labour approval) processing for foreign employment and work permits.",
    },
    whatsappText: wa("Labour Approval"),
    status: "published",
    featured: true,
    popular: true,
    related: ["police-clearance", "visa-documentation"],
  },
  {
    slug: "europass-cv",
    category: "cv-career",
    name: { en: "Europass CV", ne: "युरोपास सीभी" },
    summary: {
      en: "Professional Europass CV creation following European standards for international jobs.",
    },
    whatsappText: wa("Europass CV"),
    status: "published",
    featured: true,
    popular: true,
    related: ["cover-letter", "custom-cv"],
  },
  {
    slug: "custom-cv",
    category: "cv-career",
    name: { en: "Normal / Custom CV", ne: "सामान्य / अनुकूल सीभी" },
    summary: {
      en: "Tailored CVs for specific industries and job applications with professional formatting.",
    },
    whatsappText: wa("Custom CV"),
    status: "published",
    related: ["cover-letter", "europass-cv"],
  },
  {
    slug: "cover-letter",
    category: "cv-career",
    name: { en: "Cover Letter", ne: "कभर लेटर" },
    summary: {
      en: "Professional cover letters customized to match your CV and target job positions.",
    },
    whatsappText: wa("Cover Letter"),
    status: "published",
    related: ["europass-cv", "custom-cv"],
  },
  {
    slug: "visa-date-booking",
    category: "visa-foreign-documentation",
    name: { en: "Visa Date Booking", ne: "भिसा मिति बुकिङ" },
    summary: { en: "Assistance with visa appointment scheduling for embassies and consulates." },
    whatsappText: wa("Visa Date Booking"),
    status: "published",
    featured: true,
    related: ["visa-documentation"],
  },
  {
    slug: "visa-documentation",
    category: "visa-foreign-documentation",
    name: { en: "Visa Documentation", ne: "भिसा कागजात" },
    summary: {
      en: "Complete visa documentation support including forms, requirements, and checklists.",
    },
    whatsappText: wa("Visa Documentation"),
    status: "published",
    popular: true,
    related: ["visa-date-booking", "police-clearance"],
  },
  {
    slug: "ppan-registration",
    category: "government-documentation",
    name: { en: "Personal PAN (PPAN) Application", ne: "व्यक्तिगत प्यान दर्ता" },
    summary: {
      en: "Permanent account number (PPAN) application and tax registration assistance.",
    },
    whatsappText: wa("PPAN Application"),
    status: "published",
    related: ["nid-passport-enrollment"],
  },
  {
    slug: "nid-passport-enrollment",
    category: "government-documentation",
    name: { en: "Enrollment for NID & Passport", ne: "राष्ट्रिय परिचयपत्र तथा राहदानी दर्ता" },
    summary: { en: "National ID and passport enrollment assistance with document preparation." },
    whatsappText: wa("NID and Passport"),
    status: "published",
    popular: true,
    related: ["ppan-registration"],
  },
  {
    slug: "other-services",
    category: "other",
    name: { en: "Other Services", ne: "अन्य सेवा" },
    summary: {
      en: "Additional documentation and verification services for various official requirements.",
    },
    whatsappText: wa("Other Services"),
    status: "published",
  },

  // ---------- from the brief: drafts until the owner confirms ----------
  ...(
    [
      ["police-report-consular-stamp", "government-documentation", "Police Report with Consular Stamp"],
      ["e-passport-assistance", "government-documentation", "E-Passport Application Assistance"],
      ["covid-vaccination-qr", "government-documentation", "COVID Vaccination QR Code"],
      ["feims-assistance", "government-documentation", "FEIMS-related Assistance"],
      ["consular-services", "government-documentation", "Consular Services Assistance"],
      ["professional-cv", "cv-career", "Professional CV"],
      ["canadian-cv", "cv-career", "Canadian Format CV"],
      ["cv-cover-letter-combo", "cv-career", "CV and Cover Letter Combo"],
      ["cv-editing", "cv-career", "CV Editing and Updating"],
      ["job-application-assistance", "cv-career", "Job Application Assistance"],
      ["demat-account", "share-market", "Demat Account Assistance"],
      ["mero-share-setup", "share-market", "Mero Share Setup"],
      ["broker-account", "share-market", "Broker Account Assistance"],
      ["tms-setup", "share-market", "TMS Account Setup"],
      ["crn-assistance", "share-market", "CRN Assistance"],
      ["share-market-kyc", "share-market", "Share Market KYC Assistance"],
      ["uae-mofa-attestation", "visa-foreign-documentation", "UAE MOFA Attestation Assistance"],
      ["uae-document-attestation", "visa-foreign-documentation", "UAE Document Attestation Assistance"],
      ["uae-visa-application", "visa-foreign-documentation", "UAE Visa Application Assistance"],
      ["uae-visa-status", "visa-foreign-documentation", "UAE Visa Status Assistance"],
      ["foreign-employment-documentation", "visa-foreign-documentation", "Foreign Employment Documentation"],
      ["jft-basic-booking", "japan-korea", "JFT-Basic Booking Assistance"],
      ["jlpt-booking", "japan-korea", "JLPT Booking Assistance"],
      ["ssw-exam-booking", "japan-korea", "SSW Exam Booking Assistance"],
      ["korea-visa-appointment", "japan-korea", "Korea Visa Appointment Assistance"],
      ["domestic-air-tickets", "travel-ticketing", "Domestic Air Tickets"],
      ["international-air-tickets", "travel-ticketing", "International Air Tickets"],
      ["international-train-tickets", "travel-ticketing", "International Train Tickets"],
      ["dubai-visit-visa", "travel-ticketing", "Dubai Visit Visa Assistance"],
      ["tour-packages", "travel-ticketing", "Tour Packages"],
      ["life-insurance", "insurance-finance", "Life Insurance Assistance"],
      ["insurance-renewal", "insurance-finance", "Insurance Renewal Assistance"],
      ["payment-assistance", "insurance-finance", "Payment Assistance"],
    ] as const
  ).map(([slug, category, en]) => ({
    slug,
    category,
    name: { en },
    summary: { en: `${en}. Details to be confirmed by Nepal Online Sewa.` },
    whatsappText: wa(en),
    status: "draft" as const,
  })),
];
