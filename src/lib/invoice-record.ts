import { getAdminDb } from "@/lib/supabase/admin";

const OPTIONAL_COLUMNS = ["kinds", "companyName", "engagementId"] as const;

function withoutOptionalColumns(row: Record<string, unknown>): Record<string, unknown> {
  const next = { ...row };
  for (const column of OPTIONAL_COLUMNS) {
    delete next[column];
  }
  return next;
}

function isMissingColumn(message: string): boolean {
  return OPTIONAL_COLUMNS.some((column) => message.includes(column));
}

export async function saveInvoiceRecord(row: Record<string, unknown>): Promise<boolean> {
  const db = getAdminDb();
  const inserted = await db.from("Invoice").insert(row);
  if (!inserted.error) return true;

  if (inserted.error.code === "23505" && typeof row.stripeInvoiceId === "string") {
    const patch = { ...row };
    delete patch.id;
    delete patch.createdAt;
    const updated = await db.from("Invoice").update(patch).eq("stripeInvoiceId", row.stripeInvoiceId);
    if (!updated.error) return true;
    if (!isMissingColumn(updated.error.message)) return false;
    const fallback = withoutOptionalColumns(patch);
    if (!fallback.tenantId) return false;
    const retried = await db.from("Invoice").update(fallback).eq("stripeInvoiceId", row.stripeInvoiceId);
    return !retried.error;
  }

  if (!isMissingColumn(inserted.error.message) || !row.tenantId) return false;
  const retried = await db.from("Invoice").insert(withoutOptionalColumns(row));
  return !retried.error;
}
