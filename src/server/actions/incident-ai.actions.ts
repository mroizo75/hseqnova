"use server";

import { analyseIncident, type IncidentAnalysis } from "@/lib/ai-hseq";
import { hasAiAddon } from "@/lib/ai-gate";
import { getAuthContext } from "@/lib/server-authorization";
import { loadRecordContext } from "@/server/actions/record-link.actions";

export async function suggestIncidentTreatment(input: {
  incidentId: string;
  title: string;
  description: string;
  type: string;
  location?: string | null;
}): Promise<{ success: true; draft: IncidentAnalysis } | { success: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth) return { success: false, error: "Sign in required" };
  const enabled = await hasAiAddon(auth.tenantId);
  if (!enabled) return { success: false, error: "AI is not included for this company" };

  const context = await loadRecordContext("incident", input.incidentId);
  const linkedSummary = [
    ...context.links.map((link) => `${link.type} ${link.recordId} (${link.relation})`),
    ...context.attachments.map((file) => `Photo: ${file.name} (${file.sourceLabel})`),
  ].join("\n");

  try {
    const draft = await analyseIncident(auth.tenantId, {
      title: input.title,
      description: input.description,
      type: input.type,
      location: input.location ?? undefined,
      linkedSummary,
    });
    return { success: true, draft };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not draft a suggestion";
    return { success: false, error: message };
  }
}
