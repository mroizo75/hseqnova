"use client";

import { useState } from "react";
import { suggestIncidentTreatment } from "@/server/actions/incident-ai.actions";
import type { IncidentAnalysis } from "@/lib/ai-hseq";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

type IncidentAiDraftProps = {
  incidentId: string;
  title: string;
  description: string;
  type: string;
  location: string | null;
};

export function IncidentAiDraft(props: IncidentAiDraftProps) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<IncidentAnalysis | null>(null);

  async function onSuggest() {
    setBusy(true);
    const result = await suggestIncidentTreatment(props);
    setBusy(false);
    if (!result.success) {
      toast({
        variant: "destructive",
        title: "No suggestion",
        description: "error" in result ? result.error : "Could not draft a suggestion",
      });
      return;
    }
    setDraft(result.draft);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI suggestion</CardTitle>
        <CardDescription>
          A draft for the investigation. Nothing is saved until you write it into the incident yourself.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button type="button" variant="outline" className="bg-transparent" onClick={onSuggest} disabled={busy}>
          {busy ? "Drafting…" : "Draft from the linked records"}
        </Button>
        {draft ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium">Possible causes</p>
            <ul className="list-disc pl-5">
              {draft.rootCauses.map((cause) => (
                <li key={cause}>{cause}</li>
              ))}
            </ul>
            <p className="font-medium">Suggested actions</p>
            <ul className="list-disc pl-5">
              {draft.recommendedActions.map((action) => (
                <li key={action.action}>{action.action}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
