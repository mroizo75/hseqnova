import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";
import { SiteRegister } from "@/features/sites/components/site-register";

export const metadata = { title: "Sites" };

export default async function SitesPage({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");
  const params = await searchParams;
  const db = getAdminDb();
  const { data: sites } = await db
    .from("Site")
    .select("id, name, address, active")
    .eq("tenantId", auth.tenantId)
    .order("name");
  const siteRows = (sites ?? []) as Array<{ id: string; name: string; address: string | null; active: boolean }>;
  const selected = params.site && siteRows.some((site) => site.id === params.site) ? params.site : null;
  const assetQuery = db.from("Asset").select("id, name, siteId").eq("tenantId", auth.tenantId);
  const inspectionQuery = db.from("Inspection").select("id, title, siteId, scheduledDate").eq("tenantId", auth.tenantId);
  const [{ data: assets }, { data: inspections }] = await Promise.all([
    selected ? assetQuery.eq("siteId", selected) : assetQuery,
    selected ? inspectionQuery.eq("siteId", selected) : inspectionQuery,
  ]);

  return (
    <SiteRegister
      sites={siteRows}
      selectedId={selected}
      assets={(assets ?? []) as Array<{ id: string; name: string; siteId: string | null }>}
      inspections={(inspections ?? []) as Array<{ id: string; title: string; siteId: string | null; scheduledDate: string }>}
      canAdd={auth.role === "ADMIN" || auth.role === "HMS" || auth.role === "LEDER"}
    />
  );
}
