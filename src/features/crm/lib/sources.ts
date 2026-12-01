import { CRM_SOURCES, type CrmSource } from "@/features/crm/lib/types";

export function groupCompaniesBySource<T extends { source: string }>(
  companies: T[],
): Array<{ source: CrmSource; companies: T[] }> {
  const known = new Set<string>(CRM_SOURCES);
  const buckets = new Map<CrmSource, T[]>(CRM_SOURCES.map((source) => [source, []]));
  for (const company of companies) {
    const source = known.has(company.source) ? (company.source as CrmSource) : "OTHER";
    buckets.get(source)?.push(company);
  }
  return CRM_SOURCES.map((source) => ({ source, companies: buckets.get(source) ?? [] })).filter(
    (group) => group.companies.length > 0,
  );
}
