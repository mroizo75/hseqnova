"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { appointExternalCompetentPerson } from "@/server/actions/org-chart.actions";

export type AuthorisedCompetentPerson = {
  id: string;
  name: string;
  email: string;
  appointedHere: boolean;
};

export function AppointCompetentPerson({ people }: { people: AuthorisedCompetentPerson[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const appoint = async (userId: string) => {
    setPendingId(userId);
    setError(null);
    const result = await appointExternalCompetentPerson(userId);
    setPendingId(null);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="text-lg font-semibold">Competent person for this company</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        MHSWR 1999 regulation 7 lets an employer appoint one or more competent persons. A person
        authorised by HSEQ Nova can hold that appointment at many companies. Appointing them here
        names them on this chart and gives them access to this company only.
      </p>
      {people.length === 0 ? (
        <p className="mt-4 text-sm">No authorised competent person is available yet.</p>
      ) : (
        <ul className="mt-4 divide-y">
          {people.map((person) => (
            <li key={person.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{person.name}</p>
                <p className="text-sm text-muted-foreground">{person.email}</p>
              </div>
              {person.appointedHere ? (
                <p className="text-sm font-medium text-emerald-800">Appointed for this company</p>
              ) : (
                <Button type="button" disabled={pendingId === person.id} onClick={() => appoint(person.id)}>
                  {pendingId === person.id ? "Appointing…" : "Appoint for this company"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
    </section>
  );
}
