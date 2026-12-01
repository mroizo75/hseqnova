"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    label: "Work",
    items: [
      { href: "/admin/crm", label: "Today", match: "exact" as const },
      { href: "/admin/crm/pipeline", label: "Pipeline", match: "pipeline" as const },
      { href: "/admin/crm/tasks", label: "Tasks", match: "prefix" as const },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/admin/crm/companies", label: "Companies", match: "prefix" as const },
      { href: "/admin/crm/sources", label: "Sources", match: "prefix" as const },
    ],
  },
  {
    label: "Meetings",
    items: [
      { href: "/admin/crm/demos", label: "Product demos", match: "prefix" as const },
      { href: "/admin/crm/training", label: "Training", match: "prefix" as const },
    ],
  },
] as const;

function isActive(pathname: string, href: string, match: "exact" | "prefix" | "pipeline"): boolean {
  if (match === "exact") return pathname === href;
  if (match === "pipeline") {
    return pathname.startsWith("/admin/crm/pipeline") || pathname.startsWith("/admin/crm/deals");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function CrmWorkspaceNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="CRM" className="lg:w-52 lg:shrink-0 lg:border-r lg:pr-4">
      <p className="hidden px-3 pb-3 text-sm font-semibold lg:block">CRM</p>
      <div className="flex gap-4 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible">
        {SECTIONS.map((section) => (
          <div key={section.label} className="min-w-fit lg:min-w-0">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {section.label}
            </p>
            <ul className="mt-1 flex gap-1 lg:block lg:space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block whitespace-nowrap rounded-md px-3 py-1.5 text-sm",
                        active ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
