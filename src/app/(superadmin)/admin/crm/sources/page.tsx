import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePlatformStaff } from "@/lib/require-platform-staff";
import { isSalesStaff } from "@/lib/platform-access";
import { loadCrmCompanies } from "@/server/queries/crm.queries";
import { groupCompaniesBySource } from "@/features/crm/lib/sources";
import { CRM_SOURCE_LABELS, CRM_STAGE_LABELS, formatGbp } from "@/features/crm/lib/labels";
import type { CrmDealStage, CrmSource } from "@/features/crm/lib/types";

export default async function CrmSourcesPage() {
  const staff = await requirePlatformStaff();
  if (!staff || !isSalesStaff(staff)) {
    redirect("/admin");
  }

  const groups = groupCompaniesBySource(await loadCrmCompanies(staff));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Sources</h1>
        <p className="text-muted-foreground">
          Where each company came from. Website, a package enquiry, a referral, or a record added by hand.
        </p>
      </div>
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No companies yet.</p>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.source}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {CRM_SOURCE_LABELS[group.source as CrmSource]} · {group.companies.length}
              </h2>
              <ul className="mt-2 divide-y rounded-lg border bg-card">
                {group.companies.map((company) => (
                  <li key={company.id}>
                    <Link
                      href={`/admin/crm/companies/${company.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-accent"
                    >
                      <span>
                        <span className="font-medium">{company.name}</span>
                        {company.city ? <span className="text-muted-foreground"> · {company.city}</span> : null}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {company.openDeal
                          ? `${CRM_STAGE_LABELS[company.openDeal.stage as CrmDealStage]} · ${formatGbp(company.openDeal.valueGbp)}`
                          : "No open deal"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
