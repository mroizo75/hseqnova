import { redirect, notFound } from "next/navigation";
import { getAuthContext } from "@/lib/server-authorization";
import { loadGoal, loadGoalUsers } from "@/server/queries/goals.queries";
import { Button } from "@/components/ui/button";
import { GoalForm } from "@/features/goals/components/goal-form";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function EditGoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }

  const goal = await loadGoal(auth.tenantId, id);
  if (!goal) {
    notFound();
  }

  const users = await loadGoalUsers(auth.tenantId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href={`/dashboard/goals/${goal.id}`}>
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Tilbake til mål
          </Button>
        </Link>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Rediger mål</h1>
        <p className="text-muted-foreground">{goal.title}</p>
      </div>

      <GoalForm tenantId={auth.tenantId} users={users} goal={goal} mode="edit" />
    </div>
  );
}

