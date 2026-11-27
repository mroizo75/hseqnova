import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";
import { PreUseCheckForm } from "@/features/assets/components/pre-use-check-form";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Daily checks" };

export default async function DailyChecksPage() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");
  const { data } = await getAdminDb()
    .from("Asset")
    .select("id, name, category, operatorId")
    .eq("tenantId", auth.tenantId)
    .order("name");
  const assets = ((data ?? []) as Array<{ id: string; name: string; category: string; operatorId: string | null }>).filter(
    (asset) => !asset.operatorId || asset.operatorId === auth.userId,
  );

  return (
    <div className="space-y-6 p-4">
      <Button variant="ghost" asChild>
        <Link href="/ansatt">Back</Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold">Daily checks</h1>
        <p className="text-sm text-muted-foreground">
          Pre-use checks for vehicles, fork-lift trucks and machinery. A defect opens an action. PUWER 1998.
        </p>
      </div>
      {assets.length === 0 ? (
        <p className="text-sm text-muted-foreground">No equipment is assigned to you yet.</p>
      ) : (
        <PreUseCheckForm assets={assets.map((asset) => ({ id: asset.id, name: asset.name, category: asset.category }))} />
      )}
    </div>
  );
}
