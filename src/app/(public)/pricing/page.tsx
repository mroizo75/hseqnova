import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  PAGE_METADATA,
  getCanonicalUrl,
  getOpenGraphDefaults,
  getTwitterDefaults,
  ROBOTS_CONFIG,
  SITE_CONFIG,
} from "@/lib/seo-config";
import {
  ADDON_PACKS,
  ANNUAL_DISCOUNT_PERCENT,
  HSEQ_CORE,
  VAT_REVERSE_CHARGE_NOTE,
  yearlyPriceGbp,
} from "@/lib/billing-catalog";

export const metadata: Metadata = {
  title: PAGE_METADATA.priser.title,
  description: PAGE_METADATA.priser.description,
  alternates: { canonical: getCanonicalUrl("/pricing") },
  robots: ROBOTS_CONFIG,
  openGraph: getOpenGraphDefaults(
    PAGE_METADATA.priser.title,
    PAGE_METADATA.priser.description,
    "/pricing"
  ),
  twitter: getTwitterDefaults(PAGE_METADATA.priser.title, PAGE_METADATA.priser.description),
};

function formatGbp(amount: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
}

export default function PricingPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-16">
      <h1 className="mb-4 text-4xl font-bold">Pricing</h1>
      <p className="mb-8 text-muted-foreground">
        One price per company, unlimited users. Core HSEQ is always included. Add-ons are optional.
        Pay monthly, or yearly with {ANNUAL_DISCOUNT_PERCENT}% off. Self-serve checkout is card or Bacs Direct Debit.
        Invoice (Net 30) is available if you ask us. {VAT_REVERSE_CHARGE_NOTE}
      </p>
      <div className="mb-8 rounded-xl border p-8">
        <h2 className="mb-2 text-xl font-semibold">{HSEQ_CORE.name}</h2>
        <p className="mb-1 text-3xl font-bold">
          {formatGbp(HSEQ_CORE.monthlyPriceGbp)}
          <span className="text-base font-normal text-muted-foreground">/month ex VAT</span>
        </p>
        <p className="mb-1 text-sm text-muted-foreground">
          Or {formatGbp(yearlyPriceGbp(HSEQ_CORE.monthlyPriceGbp))}/year with {ANNUAL_DISCOUNT_PERCENT}% off
        </p>
        <p className="mb-4 text-sm text-muted-foreground">{HSEQ_CORE.description}</p>
        <ul className="mb-6 list-disc space-y-1 pl-5 text-sm">
          <li>Living health and safety policy</li>
          <li>Digital accident book and RIDDOR triage</li>
          <li>Risk assessments, procedures, inspections</li>
          <li>Training, fire drills, annual H&amp;S plan</li>
        </ul>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/register">Start now</Link>
          </Button>
          <Button asChild variant="outline" className="bg-transparent">
            <Link href="/book-a-demo">Book a demo</Link>
          </Button>
        </div>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Add-ons</h2>
      <ul className="mb-8 space-y-3">
        {ADDON_PACKS.map((pack) => (
          <li key={pack.id} className="rounded-lg border p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">{pack.name}</p>
              <p className="text-sm tabular-nums">
                {formatGbp(pack.monthlyPriceGbp)}/mo · {formatGbp(yearlyPriceGbp(pack.monthlyPriceGbp))}/yr
              </p>
            </div>
            <p className="text-sm text-muted-foreground">{pack.description}</p>
          </li>
        ))}
      </ul>
      <h2 className="mb-3 text-lg font-semibold">Support</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        The standard subscription includes email support and a request you can raise inside the product.
        We aim to reply within two working days, Monday to Friday, 09:00–17:00 UK time. Telephone is for
        sales and demonstrations. Certification to ISO 45001, ISO 9001 or ISO 14001 is granted by a
        UKAS-accredited body, not by the software.
      </p>
      <p className="text-sm text-muted-foreground">
        Need invoice billing? Email {SITE_CONFIG.contactEmail}.
      </p>
    </div>
  );
}
