"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADDON_PACKS } from "@/lib/billing-catalog";
import {
  agreedPackageAmount,
  aiEnabledForAgreement,
  normalisePackIds,
  type AiCommercialMode,
  type AgreementInterval,
} from "@/lib/commercial-agreement";
import { createId } from "@/lib/ids";
import { requirePlatformStaff } from "@/lib/require-platform-staff";
import { getAdminDb } from "@/lib/supabase/admin";
import {
  activateAddonPackForTenant,
  cancelAddonPackImmediately,
  loadEnabledBillingModuleKeys,
  upsertSubscriptionTotal,
} from "@/server/queries/billing.queries";

const schema = z.object({
  tenantId: z.string().min(1),
  monthlyPriceGbp: z.number().positive().max(100_000),
  billingInterval: z.enum(["month", "year"]),
  includedPackIds: z.array(z.string()),
  aiMode: z.enum(["off", "included", "quoted"]),
  aiQuoteGbp: z.number().positive().max(100_000).nullable(),
});

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? fallback;
  return fallback;
}

export async function saveCommercialAgreement(input: z.infer<typeof schema>) {
  try {
    const staff = await requirePlatformStaff();
    if (!staff?.isSuperAdmin) {
      return { success: false as const, error: "Only a superadmin can set the agreed price" };
    }
    const validated = schema.parse(input);
    if (validated.aiMode === "quoted" && !validated.aiQuoteGbp) {
      return { success: false as const, error: "Enter the AI price for a quoted offer" };
    }

    const packIds = normalisePackIds(validated.includedPackIds);
    const now = new Date().toISOString();
    const db = getAdminDb();
    const row = {
      tenantId: validated.tenantId,
      monthlyPriceGbp: validated.monthlyPriceGbp,
      billingInterval: validated.billingInterval,
      includedPackIds: packIds,
      aiMode: validated.aiMode,
      aiQuoteGbp: validated.aiMode === "quoted" ? validated.aiQuoteGbp : null,
      active: true,
      updatedAt: now,
    };

    const { data: existing } = await db
      .from("TenantCommercialAgreement")
      .select("id")
      .eq("tenantId", validated.tenantId)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await db.from("TenantCommercialAgreement").update(row).eq("id", existing.id);
      if (error) throw { code: "AGREEMENT_UPDATE_FAILED", message: error.message };
    } else {
      const { error } = await db.from("TenantCommercialAgreement").insert({ id: createId(), ...row, createdAt: now });
      if (error) throw { code: "AGREEMENT_CREATE_FAILED", message: error.message };
    }

    const selected = new Set(packIds);
    for (const pack of ADDON_PACKS) {
      if (selected.has(pack.id)) {
        await activateAddonPackForTenant({ tenantId: validated.tenantId, packId: pack.id, status: "ACTIVE" });
      } else {
        await cancelAddonPackImmediately({ tenantId: validated.tenantId, packId: pack.id });
      }
    }

    const enabled = await loadEnabledBillingModuleKeys(validated.tenantId);
    const interval = validated.billingInterval as AgreementInterval;
    const price = agreedPackageAmount({
      monthlyPriceGbp: validated.monthlyPriceGbp,
      billingInterval: interval,
    });
    await upsertSubscriptionTotal(validated.tenantId, enabled, interval, price);

    const { error: aiError } = await db
      .from("Tenant")
      .update({
        aiAddonEnabled: aiEnabledForAgreement(validated.aiMode as AiCommercialMode, true),
        aiAddonEnabledAt: validated.aiMode === "off" ? null : now,
        updatedAt: now,
      })
      .eq("id", validated.tenantId);
    if (aiError) throw { code: "AI_FLAG_FAILED", message: aiError.message };

    revalidatePath(`/admin/tenants/${validated.tenantId}`);
    revalidatePath("/dashboard");
    return { success: true as const, price };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not save the agreement") };
  }
}
