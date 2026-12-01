import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { TRAINING_COURSES, trainingCourseByKey } from "@/features/training-sales/lib/catalogue";
import { TrainingEnquiryForm } from "@/features/training-sales/components/training-enquiry-form";

export const metadata = {
  title: "Courses we offer",
  description: "Workplace competence courses delivered by HSEQ Nova and recorded in this organisation.",
};

export default async function OfferedCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");

  const courseKey = (await searchParams).course;
  const selected = trainingCourseByKey(courseKey) ?? TRAINING_COURSES[0];

  const db = getAdminDb();
  const [tenantResult, userResult] = await Promise.all([
    db.from("Tenant").select("name, contactPhone").eq("id", auth.tenantId).maybeSingle(),
    db.from("User").select("name, email").eq("id", auth.userId).maybeSingle(),
  ]);
  if (tenantResult.error) {
    throw { code: "TRAINING_CATALOGUE_TENANT", message: tenantResult.error.message };
  }
  if (userResult.error) {
    throw { code: "TRAINING_CATALOGUE_USER", message: userResult.error.message };
  }
  const tenant = tenantResult.data as { name: string; contactPhone: string | null } | null;
  const user = userResult.data as { name: string | null; email: string } | null;

  return (
    <div className="space-y-8">
      <div>
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/dashboard/training">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to training
          </Link>
        </Button>
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl lg:text-3xl">
          <GraduationCap className="h-7 w-7" />
          Courses we offer
        </h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Competence training delivered by HSEQ Nova, in English, on the equipment your people use.
          Suitable and sufficient training is the duty (HSWA 1974 s.2(2)(c); MHSWR 1999 reg. 13; PUWER 1998 reg. 9).
          These courses do not issue an IPAF, PASMA or CISRS card.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {TRAINING_COURSES.map((course) => {
          const active = course.key === selected.key;
          return (
            <article
              key={course.key}
              id={course.key}
              className={`rounded-lg border bg-card p-5 ${active ? "border-emerald-700 ring-1 ring-emerald-700" : ""}`}
            >
              <h2 className="text-lg font-semibold">{course.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{course.audience}</p>
              <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{course.law}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                {course.topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted-foreground">
                Recorded as competent for {course.defaultValidityMonths} months.
              </p>
              <Button asChild variant={active ? "default" : "outline"} className="mt-4">
                <Link href={`/dashboard/training/catalogue?course=${course.key}#request`}>
                  Request this course
                </Link>
              </Button>
            </article>
          );
        })}
      </div>

      <section id="request" className="max-w-3xl scroll-mt-6">
        <h2 className="text-xl font-semibold">Request {selected.title}</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          We confirm the date and send an invoice in pounds. People who complete the course are recorded here, with a review date.
        </p>
        <TrainingEnquiryForm
          key={selected.key}
          courses={TRAINING_COURSES.map((course) => ({ key: course.key, title: course.title }))}
          initialCourseKey={selected.key}
          defaults={{
            companyName: tenant?.name ?? "",
            contactName: user?.name ?? "",
            contactEmail: user?.email ?? auth.userEmail,
            contactPhone: tenant?.contactPhone ?? "",
          }}
        />
      </section>
    </div>
  );
}
