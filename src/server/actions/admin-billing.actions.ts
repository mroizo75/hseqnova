"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePlatformStaff } from "@/lib/require-platform-staff";
import { canSeeOrganisations } from "@/lib/platform-access";
import { getAdminDb } from "@/lib/supabase/admin";
import { getAddonPack, isAddonPackActive } from "@/lib/billing-catalog";
import {
  activateAddonPackForTenant,
  loadEnabledBillingModuleKeys,
  upsertSubscriptionTotal,
} from "@/server/queries/billing.queries";

const grantSchema = z.object({
  tenantId: z.string().min(1),
  packId: z.string().min(1),
  trialMonths: z.number().int().min(0).max(12),
});

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

async function requireOrgStaff() {
  const staff = await requirePlatformStaff();
  if (!staff || !canSeeOrganisations(staff)) {
    throw { code: "FORBIDDEN", message: "Only platform staff can change company add-ons" };
  }
  return staff;
}

export async function grantTenantAddonPack(input: {
  tenantId: string;
  packId: string;
  trialMonths: number;
}) {
  try {
    await requireOrgStaff();
    const validated = grantSchema.parse(input);
    const pack = getAddonPack(validated.packId);
    if (!pack) {
      return { success: false as const, error: "Unknown add-on pack" };
    }

    const { data: tenant, error } = await getAdminDb()
      .from("Tenant")
      .select("id")
      .eq("id", validated.tenantId)
      .maybeSingle();
    if (error) {
      throw { code: "TENANT_LOOKUP_FAILED", message: error.message };
    }
    if (!tenant) {
      return { success: false as const, error: "Company not found" };
    }

    const enabled = await loadEnabledBillingModuleKeys(validated.tenantId);
    if (!isAddonPackActive(enabled, pack)) {
      const endsAt =
        validated.trialMonths > 0
          ? new Date(Date.now() + validated.trialMonths * 30 * 24 * 60 * 60 * 1000).toISOString()
          : null;
      await activateAddonPackForTenant({
        tenantId: validated.tenantId,
        packId: pack.id,
        status: validated.trialMonths > 0 ? "TRIAL" : "ACTIVE",
        endsAt,
      });
    }

    const nextKeys = await loadEnabledBillingModuleKeys(validated.tenantId);
    const price = await upsertSubscriptionTotal(validated.tenantId, nextKeys, "month");

    revalidatePath(`/admin/tenants/${validated.tenantId}`);
    revalidatePath("/admin/tenants");
    revalidatePath("/dashboard");
    return { success: true as const, price, trialEndsAt: null };
  } catch (error: unknown) {
    return { success: false as const, error: errorMessage(error, "Could not grant the add-on") };
  }
}

export async function revokeTenantAddonPack(input: { tenantId: string; packId: string }) {
  try {
    await requireOrgStaff();
    const pack = getAddonPack(input.packId);
    if (!pack) {
      return { success: false as const, error: "Unknown add-on pack" };
    }
    return {
      success: false as const,
      error: `${pack.name} is included in the £29 subscription and is not removed.`,
    };
  } catch (error: unknown) {
    return { success: false as const, error: errorMessage(error, "Could not revoke the add-on") };
  }
}
