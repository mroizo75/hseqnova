"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createId } from "@/lib/ids";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().max(200).optional(),
});

export async function createSite(input: z.infer<typeof schema>) {
  const auth = await getAuthContext();
  if (!auth) return { success: false as const, error: "Sign in required" };
  if (auth.role !== "ADMIN" && auth.role !== "HMS" && auth.role !== "LEDER") {
    return { success: false as const, error: "Only a manager can add a site" };
  }
  const validated = schema.parse(input);
  const now = new Date().toISOString();
  const { error } = await getAdminDb().from("Site").insert({
    id: createId(),
    tenantId: auth.tenantId,
    name: validated.name,
    address: validated.address || null,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  if (error) return { success: false as const, error: error.message };
  revalidatePath("/dashboard/sites");
  return { success: true as const };
}
