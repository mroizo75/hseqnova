"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createId } from "@/lib/ids";
import { preUseOpensAction, type PreUseResult } from "@/lib/knowledge-check";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";
import { insertMeasure } from "@/server/queries/measures.queries";

const schema = z.object({
  assetId: z.string().min(1),
  result: z.enum(["PASS", "CONDITIONAL_PASS", "FAIL", "REQUIRES_REPAIR"]),
  findings: z.string().max(4000).optional(),
});

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

export async function submitPreUseCheck(input: z.infer<typeof schema>) {
  try {
    const auth = await getAuthContext();
    if (!auth) return { success: false as const, error: "Sign in required" };
    const validated = schema.parse(input);
    const db = getAdminDb();
    const { data: asset, error: assetError } = await db
      .from("Asset")
      .select("id, name")
      .eq("id", validated.assetId)
      .eq("tenantId", auth.tenantId)
      .maybeSingle();
    if (assetError || !asset) return { success: false as const, error: "Equipment was not found" };

    const now = new Date().toISOString();
    const inspectionId = createId();
    const { error } = await db.from("AssetInspection").insert({
      id: inspectionId,
      tenantId: auth.tenantId,
      assetId: asset.id,
      inspectionDate: now,
      inspectedBy: auth.userId,
      inspectionType: "PRE_USE",
      result: validated.result,
      findings: validated.findings?.trim() || null,
      actionRequired: preUseOpensAction(validated.result as PreUseResult) ? validated.findings?.trim() || "Defect found on pre-use check" : null,
      createdById: auth.userId,
      createdAt: now,
      updatedAt: now,
    });
    if (error) throw { code: "CHECK_FAILED", message: error.message };

    if (preUseOpensAction(validated.result as PreUseResult)) {
      const due = new Date();
      due.setDate(due.getDate() + 7);
      const measure = await insertMeasure({
        tenantId: auth.tenantId,
        title: `Defect on ${String(asset.name)}`,
        description: validated.findings?.trim() || "Pre-use check failed",
        dueAt: due,
        responsibleId: auth.userId,
        category: "CORRECTIVE",
        assetInspectionId: inspectionId,
        createdById: auth.userId,
      });
      await db.from("RecordLink").insert({
        id: createId(),
        tenantId: auth.tenantId,
        fromType: "assetInspection",
        fromId: inspectionId,
        toType: "measure",
        toId: measure.id,
        relation: "follows",
        createdById: auth.userId,
      });
    }

    revalidatePath("/ansatt/checks");
    revalidatePath("/dashboard/assets");
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not save the check") };
  }
}
