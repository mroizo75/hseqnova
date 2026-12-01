/**
 * HSEQ Nova SEO configuration for the UK product.
 */

const CANONICAL_ORIGIN = "https://www.hseqnova.co.uk";

/** One public host. Apex and a missing scheme both become the www origin. Localhost is left alone. */
export function canonicalSiteOrigin(raw: string | undefined): string {
  const value = raw?.trim() || CANONICAL_ORIGIN;
  const withProtocol = (value.startsWith("http") ? value : `https://${value}`).replace(/\/+$/, "");
  try {
    const url = new URL(withProtocol);
    if (url.hostname === "hseqnova.co.uk") {
      url.protocol = "https:";
      url.hostname = "www.hseqnova.co.uk";
    }
    return url.origin;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

const normalizedBaseUrl = canonicalSiteOrigin(process.env.NEXT_PUBLIC_APP_URL);

export const SITE_CONFIG = {
  name: "HSEQ Nova",
  tagline: "Health, safety, environment and quality software for the UK",
  description: "HSEQ software for UK employers. Digital accident book, RIDDOR triage, living H&S policy, RAMS, COSHH, CDM and a digital site safety board. Priced per company, unlimited users.",
  url: normalizedBaseUrl,
  locale: "en_GB",
  contactName: "Callum",
  contactPhone: "07498 312139",
  contactPhoneTel: "+447498312139",
  contactEmail: "callum@hseqnova.co.uk",
  socialMedia: {
    linkedin: "https://www.linkedin.com/company/hseqnova",
    facebook: "",
  },
} as const;

export const PRIMARY_KEYWORDS = [
  "health and safety software UK",
  "HSEQ software",
  "digital accident book",
  "RIDDOR reporting software",
  "RAMS software",
  "COSHH assessment software",
  "CDM 2015 software",
  "CHAS",
  "Constructionline",
  "SSIP",
  "digital site safety board",
  "ISO 45001 software",
  "workplace inspection software",
] as const;

export const SECONDARY_KEYWORDS = [
  "health and safety policy template UK",
  "competent person software",
  "F10 notification",
  "construction phase plan software",
  "permit to work software",
  "DSE assessment software",
  "fire drill log",
  "SmartQHSE alternative",
  "HSE Cloud alternative",
  "Citation alternative",
  "Alcumus alternative",
  "SafetyCulture alternative",
] as const;

// Organisation structured data
export const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_CONFIG.url}/#organisation`,
  name: SITE_CONFIG.name,
  slogan: SITE_CONFIG.tagline,
  url: SITE_CONFIG.url,
  logo: `${SITE_CONFIG.url}/opengraph-image`,
  description: SITE_CONFIG.description,
  telephone: SITE_CONFIG.contactPhoneTel,
  email: SITE_CONFIG.contactEmail,
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    telephone: SITE_CONFIG.contactPhoneTel,
    email: SITE_CONFIG.contactEmail,
    availableLanguage: "English",
    areaServed: "GB",
    hoursAvailable: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "17:00",
    },
  },
  address: {
    "@type": "PostalAddress",
    addressCountry: "GB",
  },
  sameAs: [SITE_CONFIG.socialMedia.linkedin].filter(Boolean),
  areaServed: {
    "@type": "Country",
    name: "United Kingdom",
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "HSEQ software",
    itemListElement: [
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "SoftwareApplication",
          name: "HSEQ Nova",
          description:
            "The full system for £29 a month: policy, accident book, RIDDOR triage, RAMS, COSHH, CDM 2015, digital safety board, ISO and environment. Unlimited users.",
        },
      },
    ],
  },
} as const;

// BreadcrumbList for search-result navigation
export const getBreadcrumbSchema = (items: Array<{ name: string; url: string }>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: `${SITE_CONFIG.url}${item.url}`,
  })),
});

// Page metadata templates
export const PAGE_METADATA = {
  home: {
    title: "Health and Safety Software for UK Employers | HSEQ Nova",
    description:
      "Digital accident book, RIDDOR triage, living H&S policy, RAMS, COSHH and CDM. £29/month per company, unlimited users, every feature included.",
    keywords: [...PRIMARY_KEYWORDS, ...SECONDARY_KEYWORDS.slice(0, 8)].join(", "),
  },
  priser: {
    title: "Pricing — HSEQ Nova | Per company, unlimited users",
    description: "£29 a month for the whole system, or yearly with 10% off. Every feature included. Unlimited users. VAT invoices, Bacs Direct Debit or card via Stripe.",
    keywords: "health and safety software pricing UK, HSEQ software cost, per company pricing, unlimited users",
  },
  riddor: {
    title: "Digital Accident Book and RIDDOR Reporting | HSEQ Nova",
    description: "Record workplace accidents in a digital accident book. RIDDOR deaths, specified injuries, over-seven-day injuries and dangerous occurrences get the correct reporting deadline.",
    keywords: "digital accident book, RIDDOR reporting software, RIDDOR 2013, accident book software UK, workplace injury reporting",
  },
  rams: {
    title: "RAMS Software — Risk Assessments and Method Statements | HSEQ Nova",
    description: "Risk assessments and method statements for UK construction. RAMS linked to CDM duty holders, the construction phase plan and F10.",
    keywords: "RAMS software UK, risk assessment method statement, construction RAMS, CDM 2015 RAMS",
  },
  coshh: {
    title: "COSHH Assessment Software — Hazardous Substances | HSEQ Nova",
    description: "COSHH 2002 assessments, safety data sheets and health records kept for 40 years. Hazardous substance management for UK employers.",
    keywords: "COSHH assessment software, COSHH 2002, hazardous substances software, health surveillance records, SDS management",
  },
  safetyBoard: {
    title: "Digital Site Safety Board for UK Construction | HSEQ Nova",
    description: "A digital safety board for UK sites: first aider, fire marshal, principal contractor, RAMS, F10, CPP and visitor induction.",
    keywords: "digital safety board, construction site board, CDM 2015 site information, site induction board",
  },
  policy: {
    title: "Living Health and Safety Policy Software | HSEQ Nova",
    description: "A living H&S policy with statement of intent, organisation and arrangements that link to live modules. Written for HSWA s.2(3).",
    keywords: "health and safety policy software, HSWA s.2(3), written safety policy, living policy document",
  },
  software: {
    title: "HSEQ Software Built for UK Health and Safety Law | HSEQ Nova",
    description: "HSEQ software built for HSWA, MHSWR, RIDDOR, COSHH and CDM 2015. £29 a month includes every feature, with unlimited users.",
    keywords: "health and safety software UK, HSEQ software, workplace safety management, CHAS evidence, Constructionline, SSIP",
  },
  about: {
    title: "About HSEQ Nova | Health and Safety Software for the UK",
    description: "HSEQ Nova is purpose-built for UK health and safety law. One system for the accident book, RIDDOR, your written policy, inspections and training.",
    keywords: "about HSEQ Nova, UK health and safety software company, HSEQ platform",
  },
  contact: {
    title: "Contact HSEQ Nova | Get in Touch",
    description: "Get in touch with HSEQ Nova. Call 07498 312139 or email callum@hseqnova.co.uk. Book a 30-minute product demo online.",
    keywords: "contact HSEQ Nova, health and safety software support, HSEQ enquiry, book a demo",
  },
  bookDemo: {
    title: "Book a Demo | HSEQ Nova",
    description: "Pick a day and time for a 30-minute HSEQ Nova demo. Add it to Google, Outlook or Apple Calendar, or download an ICS file.",
    keywords: "book HSEQ Nova demo, health and safety software demo UK, HSEQ product walkthrough",
  },
  safetyCheck: {
    title: "Free Workplace Safety Check | HSEQ Nova",
    description:
      "A three-minute workplace safety check for UK employers. Score your arrangements out of 100 across construction, manufacturing, office, care or transport.",
    keywords: "free health and safety check, workplace safety self-assessment UK, HSEQ score",
  },
} as const;

// Open Graph defaults
export const getOpenGraphDefaults = (
  title: string,
  description: string,
  path: string = ""
) => ({
  title,
  description,
  url: `${SITE_CONFIG.url}${path}`,
  siteName: SITE_CONFIG.name,
  locale: SITE_CONFIG.locale,
  type: "website" as const,
});

// Twitter Card defaults
export const getTwitterDefaults = (title: string, description: string) => ({
  card: "summary_large_image" as const,
  title,
  description,
  creator: "@hseqnova",
});

// Robots meta tags
export const ROBOTS_CONFIG = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large" as const,
    "max-snippet": -1,
  },
} as const;

// Canonical URL helper
export const getCanonicalUrl = (path: string) => {
  return `${SITE_CONFIG.url}${path}`;
};

