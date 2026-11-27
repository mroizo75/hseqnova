import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";
import { LearningThreadForms } from "@/features/training/components/learning-thread-forms";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Toolbox and knowledge check" };

export default async function KnowledgeCheckPage() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");
  const { data } = await getAdminDb()
    .from("CourseQuestion")
    .select("id, courseKey, prompt, choices, correctIndex")
    .eq("tenantId", auth.tenantId)
    .order("createdAt");
  const questions = ((data ?? []) as Array<{ id: string; courseKey: string; prompt: string; choices: unknown }>).map(
    (row) => ({
      id: row.id,
      courseKey: row.courseKey,
      prompt: row.prompt,
      choices: Array.isArray(row.choices) ? row.choices.map(String) : [],
    }),
  );
  const canAuthor = auth.role === "ADMIN" || auth.role === "HMS" || auth.role === "LEDER";

  return (
    <div className="space-y-6 p-4">
      <Button variant="ghost" asChild>
        <Link href="/ansatt/opplaering">Back to training</Link>
      </Button>
      <LearningThreadForms questions={questions} canAuthor={canAuthor} />
    </div>
  );
}
