import { getAdminDb } from "@/lib/supabase/admin";
import {
  agreementInvoiceLines,
  normalisePackIds,
  type AiCommercialMode,
  type AgreementInterval,
  type CommercialAgreementInput,
  type InvoiceLineDraft,
} from "@/lib/commercial-agreement";

export type StoredCommercialAgreement = CommercialAgreementInput & {
  id: string;
  tenantId: string;
  active: boolean;
};

export async function loadCommercialAgreement(tenantId: string): Promise<StoredCommercialAgreement | null> {
  const { data, error } = await getAdminDb()
    .from("TenantCommercialAgreement")
    .select("id, tenantId, monthlyPriceGbp, billingInterval, includedPackIds, aiMode, aiQuoteGbp, active")
    .eq("tenantId", tenantId)
    .maybeSingle();
  if (error || !data || data.active === false) return null;
  const interval: AgreementInterval = data.billingInterval === "year" ? "year" : "month";
  const aiMode: AiCommercialMode =
    data.aiMode === "included" || data.aiMode === "quoted" ? data.aiMode : "off";
  const packIds = Array.isArray(data.includedPackIds) ? data.includedPackIds.map(String) : [];
  return {
    id: String(data.id),
    tenantId: String(data.tenantId),
    monthlyPriceGbp: Number(data.monthlyPriceGbp),
    billingInterval: interval,
    includedPackIds: normalisePackIds(packIds),
    aiMode,
    aiQuoteGbp: data.aiQuoteGbp == null ? null : Number(data.aiQuoteGbp),
    active: true,
  };
}

export async function agreementLinesForTenant(tenantId: string): Promise<InvoiceLineDraft[]> {
  const agreement = await loadCommercialAgreement(tenantId);
  if (!agreement) return [];
  return agreementInvoiceLines(agreement);
}
