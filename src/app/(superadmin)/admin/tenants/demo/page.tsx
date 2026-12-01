import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { CreateDemoOrganisationForm } from "@/features/admin/components/create-demo-organisation-form";
import { SessionUser } from "@/types";

export const metadata = {
  title: "Software access | HSEQ Nova Admin",
};

export default async function CreateDemoPage() {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser;
  if (!user?.isSuperAdmin && !user?.isSupport && !user?.isSalesManager) {
    redirect("/admin/crm");
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/tenants">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to organisations
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Give access to the software</h1>
        <div className="mt-3 max-w-2xl rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <p className="font-medium">This sends a login.</p>
          <p className="mt-1">
            The company can sign in and use HSEQ Nova for a limited time. This is not a meeting. To show the
            product on a call, use{" "}
            <Link href="/admin/crm/demos" className="underline">
              Product demos
            </Link>
            .
          </p>
        </div>
      </div>
      <CreateDemoOrganisationForm />
    </div>
  );
}
