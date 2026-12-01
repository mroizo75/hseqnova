import { ADDON_PACKS, ANNUAL_DISCOUNT_PERCENT, HSEQ_CORE, yearlyPriceGbp } from "@/lib/billing-catalog";
import { SITE_CONFIG } from "@/lib/seo-config";

export function formatGbp(amount: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
}

export const HOME_FAQS = [
  {
    question: "What is HSEQ Nova?",
    answer:
      "HSEQ Nova is health and safety software for UK employers. It keeps the written policy, digital accident book, RIDDOR triage, risk assessments, workplace inspections, training and fire drills in one system, built around HSWA, MHSWR and RIDDOR.",
  },
  {
    question: "How much does HSEQ Nova cost?",
    answer: `HSEQ Nova is ${formatGbp(HSEQ_CORE.monthlyPriceGbp)} per month excluding VAT, or ${formatGbp(yearlyPriceGbp(HSEQ_CORE.monthlyPriceGbp))} per year with ${ANNUAL_DISCOUNT_PERCENT}% off, billed per company with unlimited users. That price includes every feature: RAMS, COSHH, CDM 2015, the digital safety board, ISO 45001 and 9001, and environment. The supplier is in Norway: Stripe Tax applies reverse charge for UK VAT-registered customers, so UK VAT is not added to the card payment.`,
  },
  {
    question: "What is included in HSEQ Nova?",
    answer:
      "The £29 subscription includes a living health and safety policy, a digital accident book with RIDDOR triage, risk assessments, RAMS, COSHH, CDM 2015, the digital safety board, ISO 45001 and 9001, environment, documents, workplace inspections, fire drills, training, actions and an organisation chart. Unlimited people in the company can log in.",
  },
  {
    question: "Does HSEQ Nova include a digital accident book and RIDDOR?",
    answer:
      "Yes. You log injuries and near misses in a digital accident book. If the event is reportable under RIDDOR 2013, the system flags the correct clock: without delay for deaths, 10 days for specified injuries, and 15 days for over-seven-day injuries.",
  },
  {
    question: "Do I need RAMS, COSHH or CDM 2015?",
    answer:
      "They are already included. RAMS covers task-level risk assessments and method statements. COSHH covers hazardous substances and health records. CDM 2015 covers construction duty holders, the construction phase plan, F10 and the health and safety file. Use the parts the work needs. The price does not change.",
  },
  {
    question: "Is HSEQ Nova a consultancy or a competent person?",
    answer:
      "No. HSEQ Nova is the system your competent person and managers use. It does not replace the legal duty to appoint competent help (MHSWR regulation 7), and it is not health and safety consultancy.",
  },
  {
    question: "How do I pay?",
    answer:
      `Self-serve checkout is card or Bacs Direct Debit, monthly or yearly. Invoice (Net 30) is available if you email ${SITE_CONFIG.contactEmail}. Prices are in GBP excluding VAT.`,
  },
  {
    question: "Who can use HSEQ Nova in the company?",
    answer:
      "Everyone you give access to. The price is per company, not per seat, so first aiders, supervisors and directors can all log work without a licence count getting in the way.",
  },
] as const;

const ADDON_SCHEMA_URL: Record<string, string> = {
  rams: "/rams",
  coshh: "/coshh",
  cdm: "/pricing",
  "safety-board": "/digital-safety-board",
  iso: "/pricing",
  environment: "/pricing",
};

export function getHomePageJsonLd(): Array<Record<string, unknown>> {
  const coreUrl = `${SITE_CONFIG.url}/pricing`;

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${SITE_CONFIG.url}/#webpage`,
      url: SITE_CONFIG.url,
      name: "Health and safety software for UK employers | HSEQ Nova",
      description: SITE_CONFIG.description,
      inLanguage: "en-GB",
      isPartOf: { "@id": `${SITE_CONFIG.url}/#website` },
      about: { "@id": `${SITE_CONFIG.url}/#software` },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE_CONFIG.url}/#website`,
      url: SITE_CONFIG.url,
      name: SITE_CONFIG.name,
      description: SITE_CONFIG.description,
      inLanguage: "en-GB",
      publisher: { "@id": `${SITE_CONFIG.url}/#organisation` },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${SITE_CONFIG.url}/#software`,
      name: "HSEQ Nova",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "en-GB",
      url: SITE_CONFIG.url,
      description: SITE_CONFIG.description,
      featureList: [
        "Living health and safety policy",
        "Digital accident book",
        "RIDDOR triage",
        "Risk assessments",
        "Workplace inspections",
        "Fire drills",
        "Training records",
        "RAMS",
        "COSHH",
        "CDM 2015",
        "Digital safety board",
      ],
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "GBP",
        lowPrice: String(HSEQ_CORE.monthlyPriceGbp),
        highPrice: String(HSEQ_CORE.monthlyPriceGbp),
        offerCount: 1,
        url: coreUrl,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Offer",
      "@id": `${SITE_CONFIG.url}/#offer-core`,
      name: HSEQ_CORE.name,
      url: coreUrl,
      availability: "https://schema.org/InStock",
      price: String(HSEQ_CORE.monthlyPriceGbp),
      priceCurrency: "GBP",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: String(HSEQ_CORE.monthlyPriceGbp),
        priceCurrency: "GBP",
        valueAddedTaxIncluded: false,
        billingDuration: "P1M",
        unitText: "MONTH",
      },
      itemOffered: {
        "@type": "Service",
        name: HSEQ_CORE.name,
        description: HSEQ_CORE.description,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "HSEQ Nova included features",
      itemListElement: ADDON_PACKS.map((pack, index) => ({
        "@type": "Offer",
        position: index + 1,
        name: pack.name,
        url: `${SITE_CONFIG.url}${ADDON_SCHEMA_URL[pack.id] ?? "/pricing"}`,
        price: String(HSEQ_CORE.monthlyPriceGbp),
        priceCurrency: "GBP",
        availability: "https://schema.org/InStock",
        itemOffered: {
          "@type": "Service",
          name: pack.name,
          description: pack.description,
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: HOME_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ] as Array<Record<string, unknown>>;
}
