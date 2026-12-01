import { getCurrentUser } from "@/lib/server-action";
import { redirect } from "next/navigation";
import { getPermissions } from "@/lib/permissions";
import { OrgChartTree } from "@/features/organization/components/org-chart-tree";
import { AppointCompetentPerson } from "@/features/organization/components/appoint-competent-person";
import { loadOrgChartNodes } from "@/server/queries/org-chart.queries";
import { getAdminDb } from "@/lib/supabase/admin";
import { loadIsoTenantMembers } from "@/server/queries/iso.queries";
import { Building2 } from "lucide-react";
import { IsoWhenEnabled } from "@/features/iso/components/iso-when-enabled";
import { IsoEvidenceNote } from "@/features/iso/components/iso-evidence-note";

export default async function OrgChartPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const userTenant = user.tenants.at(0);
  if (!userTenant) {
    return <div>No access to organisation</div>;
  }

  const tenantId = userTenant.tenantId;
  const permissions = getPermissions(userTenant.role);

  const nodes = await loadOrgChartNodes(tenantId);
  const members = await loadIsoTenantMembers(tenantId);
  const { data: authorised, error: authorisedError } = await getAdminDb()
    .from("User")
    .select("id, name, email")
    .eq("canBeExternalCompetentPerson", true)
    .order("name", { ascending: true });
  if (authorisedError) {
    throw { code: "COMPETENT_PERSONS_FAILED", message: authorisedError.message };
  }
  const appointedIds = new Set(
    nodes.filter((node) => node.hsDutyKey === "competent_person" && node.userId).map((node) => node.userId),
  );
  const people = ((authorised ?? []) as Array<{ id: string; name: string | null; email: string }>)
    .filter((person) => Boolean(person.name?.trim()))
    .map((person) => ({
      id: person.id,
      name: person.name!.trim(),
      email: person.email,
      appointedHere: appointedIds.has(person.id),
    }));

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-bold sm:gap-3 sm:text-3xl">
            <Building2 className="h-6 w-6 shrink-0 text-blue-600 sm:h-8 sm:w-8" />
            Organisation chart
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Names, positions and health and safety roles (HSWA 1974 s.2(3) Part 2). Required in the
            written policy where there are five or more employees. Employees see this on the policy page.
          </p>
        </div>
      </div>

      <IsoWhenEnabled>
        <IsoEvidenceNote clause="ISO 45001 cl. 5.3 / ISO 9001 cl. 5.3" title="Roles, responsibilities and authorities" />
      </IsoWhenEnabled>

      {permissions.canManageUsers ? <AppointCompetentPerson people={people} /> : null}

      <OrgChartTree
        nodes={nodes.map((n) => ({
          id: n.id,
          parentId: n.parentId,
          title: n.title,
          name: n.name,
          department: n.department,
          hsDutyKey: n.hsDutyKey ?? null,
          hsDuty: n.hsDuty ?? null,
          userId: n.userId ?? null,
          sortOrder: n.sortOrder,
        }))}
        canManage={permissions.canManageUsers}
        members={members}
      />
    </div>
  );
}
