import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAdminDb } from "@/lib/supabase/admin";
import { RegisterForm } from "@/features/signup/components/register-form";
import { ADDON_PACKS, HSEQ_CORE, yearlyPriceGbp } from "@/lib/billing-catalog";
import { resolveTenantProductAccess } from "@/server/queries/billing.queries";
import {
  getCanonicalUrl,
  getOpenGraphDefaults,
  getTwitterDefaults,
  ROBOTS_CONFIG,
} from "@/lib/seo-config";

const pageTitle = "Start your subscription | HSEQ Nova";
const pageDescription =
  "Subscribe to HSEQ Nova for £29 a month. Every feature is included. Pay by card or Bacs Direct Debit.";

export const metadata: Metadata = {
  title: { absolute: pageTitle },
  description: pageDescription,
  alternates: { canonical: getCanonicalUrl("/register") },
  robots: ROBOTS_CONFIG,
  openGraph: getOpenGraphDefaults(pageTitle, pageDescription, "/register"),
  twitter: getTwitterDefaults(pageTitle, pageDescription),
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ pay?: string; cancelled?: string }>;
}) {
  const params = await searchParams;
  const session = await getServerSession(authOptions);
  const tenantId = session?.user && "tenantId" in session.user ? String(session.user.tenantId ?? "") : "";

  let unpaid = false;
  if (tenantId) {
    const { data } = await getAdminDb()
      .from("Tenant")
      .select("id, onboardingStatus, stripeSubscriptionId, stripeCustomerId, status, registrationType, trialEndsAt")
      .eq("id", tenantId)
      .maybeSingle();
    const access = data ? await resolveTenantProductAccess(data) : "pay";
    if (access === "ok") {
      redirect("/dashboard");
    }
    if (access === "suspended") {
      redirect("/suspended");
    }
    unpaid = access === "pay";
  }

  const mode = params.pay === "1" || unpaid ? "pay" : "signup";

  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <p className="mb-2 text-sm text-muted-foreground">
        <Link href="/pricing" className="hover:text-foreground">
          Pricing
        </Link>
        {" / "}
        Register
      </p>
      <h1 className="mb-2 text-3xl font-bold">
        {mode === "pay" ? "Complete your subscription" : "Start HSEQ Nova"}
      </h1>
      <p className="mb-4 text-muted-foreground">
        £{HSEQ_CORE.monthlyPriceGbp} a month excluding VAT, or £{yearlyPriceGbp(HSEQ_CORE.monthlyPriceGbp)} a year.
        Unlimited users. One price for the whole system.
      </p>
      <ul className="mb-8 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Living health and safety policy, accident book and RIDDOR triage</li>
        <li>Risk assessments, documents, inspections, training and fire drills</li>
        {ADDON_PACKS.map((pack) => (
          <li key={pack.id}>
            {pack.name}: {pack.description}
          </li>
        ))}
      </ul>
      <RegisterForm
        mode={mode}
        cancelled={params.cancelled === "1"}
        prefillEmail={typeof session?.user?.email === "string" ? session.user.email : ""}
      />
    </div>
  );
}
