import { CrmWorkspaceNav } from "@/features/crm/components/crm-workspace-nav";

export default function CrmWorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
      <CrmWorkspaceNav />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
