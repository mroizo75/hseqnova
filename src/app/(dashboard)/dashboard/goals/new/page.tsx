import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-authorization";
import { loadGoalUsers } from "@/server/queries/goals.queries";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GoalForm } from "@/features/goals/components/goal-form";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function NewGoalPage() {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }

  const users = await loadGoalUsers(auth.tenantId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/goals">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Tilbake til mål
          </Button>
        </Link>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Opprett nytt mål</h1>
        <p className="text-muted-foreground">ISO 9001 - 6.2 Kvalitetsmål</p>
      </div>

      <GoalForm tenantId={auth.tenantId} users={users} mode="create" />
    </div>
  );
}

