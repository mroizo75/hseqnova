import { ADDON_PACKS, HSEQ_CORE, yearlyPriceGbp, type AddonPackId } from "@/lib/billing-catalog";

export type AiCommercialMode = "off" | "included" | "quoted";
export type AgreementInterval = "month" | "year";

export type CommercialAgreementInput = {
  monthlyPriceGbp: number;
  billingInterval: AgreementInterval;
  includedPackIds: readonly string[];
  aiMode: AiCommercialMode;
  aiQuoteGbp: number | null;
};

export type InvoiceLineDraft = {
  description: string;
  quantity: number;
  unitAmount: number;
};

const PACK_IDS = new Set<string>(ADDON_PACKS.map((pack) => pack.id));

export function normalisePackIds(ids: readonly string[]): AddonPackId[] {
  return [...new Set(ids.filter((id): id is AddonPackId => PACK_IDS.has(id)))];
}

export function agreedPackageAmount(
  input: Pick<CommercialAgreementInput, "monthlyPriceGbp" | "billingInterval">,
): number {
  const monthly = Math.round(input.monthlyPriceGbp * 100) / 100;
  return input.billingInterval === "year" ? yearlyPriceGbp(monthly) : monthly;
}

export function agreementInvoiceLines(input: CommercialAgreementInput): InvoiceLineDraft[] {
  const lines: InvoiceLineDraft[] = [
    {
      description:
        input.billingInterval === "year"
          ? "HSEQ Nova — agreed package (annual)"
          : "HSEQ Nova — agreed package",
      quantity: 1,
      unitAmount: agreedPackageAmount(input),
    },
  ];
  if (input.aiMode === "quoted" && input.aiQuoteGbp != null && input.aiQuoteGbp > 0) {
    lines.push({
      description: "HSEQ Nova — AI",
      quantity: 1,
      unitAmount: Math.round(input.aiQuoteGbp * 100) / 100,
    });
  }
  return lines;
}

export function aiEnabledForAgreement(aiMode: AiCommercialMode, active: boolean): boolean {
  return active && aiMode !== "off";
}

export const ALL_INCLUDED_AGREEMENT: CommercialAgreementInput = {
  monthlyPriceGbp: HSEQ_CORE.monthlyPriceGbp,
  billingInterval: "month",
  includedPackIds: ADDON_PACKS.map((pack) => pack.id),
  aiMode: "included",
  aiQuoteGbp: null,
};
