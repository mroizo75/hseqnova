"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createId } from "@/lib/ids";
import { isRecordRelation, isRecordType, neighbourIds, otherEnd, type RecordLinkRow } from "@/lib/record-link";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";

const linkSchema = z.object({
  fromType: z.string(),
  fromId: z.string().min(1),
  toType: z.string(),
  toId: z.string().min(1),
  relation: z.string(),
});

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

async function requireEditor() {
  const auth = await getAuthContext();
  if (!auth) throw { code: "UNAUTHENTICATED", message: "Sign in required" };
  return auth;
}

export async function linkRecords(input: z.infer<typeof linkSchema>) {
  try {
    const auth = await requireEditor();
    const validated = linkSchema.parse(input);
    if (!isRecordType(validated.fromType) || !isRecordType(validated.toType) || !isRecordRelation(validated.relation)) {
      return { success: false as const, error: "Unknown record type" };
    }
    if (validated.fromType === validated.toType && validated.fromId === validated.toId) {
      return { success: false as const, error: "A record cannot link to itself" };
    }
    const db = getAdminDb();
    const { error } = await db.from("RecordLink").insert({
      id: createId(),
      tenantId: auth.tenantId,
      fromType: validated.fromType,
      fromId: validated.fromId,
      toType: validated.toType,
      toId: validated.toId,
      relation: validated.relation,
      createdById: auth.userId,
    });
    if (error && error.code !== "23505") {
      throw { code: "LINK_FAILED", message: error.message };
    }
    await mirrorLegacyLink(auth.tenantId, validated.fromType, validated.fromId, validated.toType, validated.toId);
    revalidatePath("/dashboard");
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not link the records") };
  }
}

async function mirrorLegacyLink(
  tenantId: string,
  fromType: string,
  fromId: string,
  toType: string,
  toId: string,
) {
  const db = getAdminDb();
  const pair = [fromType, toType];
  if (pair.includes("incident") && pair.includes("risk")) {
    const incidentId = fromType === "incident" ? fromId : toId;
    const riskId = fromType === "risk" ? fromId : toId;
    await db.from("Incident").update({ riskReferenceId: riskId }).eq("id", incidentId).eq("tenantId", tenantId);
  }
  if (pair.includes("incident") && pair.includes("routine")) {
    const incidentId = fromType === "incident" ? fromId : toId;
    const routineId = fromType === "routine" ? fromId : toId;
    await db.from("Incident").update({ relatedRoutineId: routineId }).eq("id", incidentId).eq("tenantId", tenantId);
  }
}

export type LinkedAttachment = {
  id: string;
  name: string;
  mime: string;
  fileKey: string;
  sourceLabel: string;
};

export async function loadRecordContext(type: string, id: string): Promise<{
  links: Array<{ id: string; type: string; recordId: string; relation: string }>;
  attachments: LinkedAttachment[];
}> {
  const auth = await getAuthContext();
  if (!auth || !isRecordType(type)) return { links: [], attachments: [] };
  const db = getAdminDb();
  const { data } = await db
    .from("RecordLink")
    .select("id, fromType, fromId, toType, toId, relation")
    .eq("tenantId", auth.tenantId)
    .or(`and(fromType.eq.${type},fromId.eq.${id}),and(toType.eq.${type},toId.eq.${id})`);
  const rows = ((data ?? []) as RecordLinkRow[]).filter(
    (row) => isRecordType(row.fromType) && isRecordType(row.toType) && isRecordRelation(row.relation),
  );
  const links = neighbourIds(rows, type, id).map((row) => {
    const other = otherEnd(row, type, id);
    return { id: row.id, type: other.type, recordId: other.id, relation: row.relation };
  });

  const ids = [id, ...links.map((link) => link.recordId)].filter((value) => /^[a-zA-Z0-9_-]+$/.test(value));
  const { data: files } = await db
    .from("Attachment")
    .select("id, name, mime, fileKey, incidentId, sjaAnalysisId, objectType, objectId")
    .eq("tenantId", auth.tenantId)
    .or(
      [
        `incidentId.in.(${ids.join(",")})`,
        `sjaAnalysisId.in.(${ids.join(",")})`,
        `objectId.in.(${ids.join(",")})`,
      ].join(","),
    );
  const attachments: LinkedAttachment[] = ((files ?? []) as Array<Record<string, string | null>>).map((file) => ({
    id: String(file.id),
    name: String(file.name ?? "File"),
    mime: String(file.mime ?? ""),
    fileKey: String(file.fileKey),
    sourceLabel: file.incidentId ? "Incident" : file.sjaAnalysisId ? "RAMS" : "Linked record",
  }));

  const findingIds = links.filter((link) => link.type === "inspectionFinding").map((link) => link.recordId);
  if (type === "inspectionFinding") findingIds.push(id);
  const { data: findings } = findingIds.length
    ? await db.from("InspectionFinding").select("id, imageKeys, title").in("id", findingIds)
    : { data: [] };
  for (const finding of (findings ?? []) as Array<{ id: string; imageKeys?: string | null; title?: string }>) {
    const keys = parseKeys(finding.imageKeys);
    keys.forEach((key, index) => {
      attachments.push({
        id: `${finding.id}-${index}`,
        name: finding.title || "Inspection photo",
        mime: "image/*",
        fileKey: key,
        sourceLabel: "Inspection",
      });
    });
  }

  return { links, attachments };
}

function parseKeys(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
