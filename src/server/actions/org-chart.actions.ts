"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, getAuthContext } from "@/lib/server-authorization";
import {
  countChildOrgChartNodes,
  deleteOrgChartNodeRecord,
  insertOrgChartNode,
  loadOrgChartNode,
  loadOrgChartNodes,
  reparentOrgChartChildren,
  updateOrgChartNodeRecord,
} from "@/server/queries/org-chart.queries";
import { HEALTH_SAFETY_POLICY_EMPLOYEE_PATH } from "@/lib/health-safety-policy";
import {
  dutyRequiresName,
  isOrgHsDutyKey,
  ORG_HS_DUTY_BY_KEY,
  assessOrgChartCoverage,
} from "@/lib/org-chart-duties";
import { assertUserIsTenantMember } from "@/server/queries/iso.queries";
import { planExternalCompetentAppointment } from "@/lib/competent-person-uk";
import { getAdminDb } from "@/lib/supabase/admin";
import { createId } from "@/lib/ids";

const ORG_CHART_PATH = "/dashboard/organisasjonskart";

function revalidateOrgChartPaths() {
  revalidatePath(ORG_CHART_PATH);
  revalidatePath(HEALTH_SAFETY_POLICY_EMPLOYEE_PATH);
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

async function resolveMemberUserId(tenantId: string, userId: string | null | undefined): Promise<string | null | { error: string }> {
  if (!userId) return null;
  const member = await assertUserIsTenantMember(tenantId, userId);
  if (!member) {
    return { error: "The competent person must already be a member of this company." };
  }
  return userId;
}

function validateDutyName(hsDutyKey: string | null | undefined, name: string | null | undefined): string | null {
  if (dutyRequiresName(hsDutyKey) && !name?.trim()) {
    return "HSE requires the name of each person with specific health and safety responsibility.";
  }
  if (hsDutyKey && !isOrgHsDutyKey(hsDutyKey)) {
    return "Unknown health and safety duty.";
  }
  return null;
}

const EXTERNAL_COMPETENT_DUTY =
  "Assists this employer to comply with health and safety law (MHSWR 1999 reg.7). The same person may be appointed by other employers. An employee is preferred where one is competent (reg.7(8)).";

export async function appointExternalCompetentPerson(userId: string) {
  try {
    const context = await requirePermission("canManageUsers");
    const db = getAdminDb();
    const { data: person, error: personError } = await db
      .from("User")
      .select("id, name, email, canBeExternalCompetentPerson")
      .eq("id", userId)
      .maybeSingle();
    if (personError) {
      return { success: false as const, error: personError.message };
    }
    if (!person?.name || String(person.name).trim().length < 2) {
      return { success: false as const, error: "The competent person needs a name on the organisation chart (HSWA 1974 s.2(3))." };
    }

    const { data: membership } = await db
      .from("UserTenant")
      .select("id")
      .eq("userId", userId)
      .eq("tenantId", context.tenantId)
      .maybeSingle();
    const nodes = await loadOrgChartNodes(context.tenantId);
    const existingNode = nodes.find(
      (node) => node.hsDutyKey === "competent_person" && node.userId === userId,
    );
    const plan = planExternalCompetentAppointment({
      canBeExternalCompetentPerson: Boolean(person.canBeExternalCompetentPerson),
      alreadyMember: Boolean(membership),
      existingNodeId: existingNode?.id ?? null,
    });
    if (plan.ok === false) {
      return { success: false as const, error: plan.message };
    }

    if (plan.createMembership) {
      const stamp = new Date().toISOString();
      const { error: membershipError } = await db.from("UserTenant").insert({
        id: createId(),
        userId,
        tenantId: context.tenantId,
        role: "HMS",
        invitationSentAt: stamp,
        createdAt: stamp,
        updatedAt: stamp,
      });
      if (membershipError) {
        return { success: false as const, error: membershipError.message };
      }
    }

    const duty = ORG_HS_DUTY_BY_KEY.competent_person;
    const md = nodes.find((node) => node.hsDutyKey === "md");
    if (plan.nodeId) {
      await updateOrgChartNodeRecord(plan.nodeId, context.tenantId, {
        name: String(person.name).trim(),
        title: duty.defaultTitle,
        hsDuty: EXTERNAL_COMPETENT_DUTY,
        userId,
      });
    } else {
      await insertOrgChartNode({
        tenantId: context.tenantId,
        parentId: md?.id ?? null,
        title: duty.defaultTitle,
        name: String(person.name).trim(),
        hsDutyKey: "competent_person",
        hsDuty: EXTERNAL_COMPETENT_DUTY,
        userId,
        sortOrder: nodes.length,
      });
    }

    revalidateOrgChartPaths();
    return { success: true as const };
  } catch (error: unknown) {
    return { success: false as const, error: errorMessage(error, "Could not appoint the competent person") };
  }
}

export async function getOrgChart() {
  try {
    const context = await getAuthContext();
    if (!context) {
      return { success: false, error: "Not authenticated" };
    }

    const nodes = await loadOrgChartNodes(context.tenantId);
    return { success: true, data: nodes };
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error, "Could not load the organisation chart") };
  }
}

export async function createOrgChartNode(input: {
  parentId?: string | null;
  title: string;
  name?: string | null;
  department?: string | null;
  hsDutyKey?: string | null;
  hsDuty?: string | null;
  userId?: string | null;
  sortOrder?: number;
}) {
  try {
    const context = await requirePermission("canManageUsers");

    if (!input.title || input.title.trim().length === 0) {
      return { success: false, error: "Title is required" };
    }

    const dutyError = validateDutyName(input.hsDutyKey, input.name);
    if (dutyError) return { success: false, error: dutyError };

    if (input.parentId) {
      const parent = await loadOrgChartNode(input.parentId, context.tenantId);
      if (!parent) {
        return { success: false, error: "Parent role not found" };
      }
    }

    const member = await resolveMemberUserId(context.tenantId, input.userId);
    if (member && typeof member === "object" && "error" in member) {
      return { success: false, error: member.error };
    }

    const node = await insertOrgChartNode({
      tenantId: context.tenantId,
      parentId: input.parentId ?? null,
      title: input.title.trim(),
      name: input.name?.trim() || null,
      department: input.department?.trim() || null,
      hsDutyKey: input.hsDutyKey && isOrgHsDutyKey(input.hsDutyKey) ? input.hsDutyKey : null,
      hsDuty: input.hsDuty?.trim() || null,
      userId: typeof member === "string" ? member : null,
      sortOrder: input.sortOrder ?? 0,
    });

    revalidateOrgChartPaths();
    return { success: true, data: node };
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error, "Could not create the organisation chart role") };
  }
}

export async function updateOrgChartNode(input: {
  id: string;
  parentId?: string | null;
  title?: string;
  name?: string | null;
  department?: string | null;
  hsDutyKey?: string | null;
  hsDuty?: string | null;
  userId?: string | null;
  sortOrder?: number;
}) {
  try {
    const context = await requirePermission("canManageUsers");

    const existing = await loadOrgChartNode(input.id, context.tenantId);
    if (!existing) {
      return { success: false, error: "Role not found" };
    }

    if (input.parentId === input.id) {
      return { success: false, error: "A role cannot be its own parent" };
    }

    const nextDutyKey = input.hsDutyKey !== undefined ? input.hsDutyKey : existing.hsDutyKey;
    const nextName = input.name !== undefined ? input.name : existing.name;
    const dutyError = validateDutyName(nextDutyKey, nextName);
    if (dutyError) return { success: false, error: dutyError };

    const patch: Record<string, unknown> = {};
    if (input.title !== undefined) patch.title = input.title.trim();
    if (input.name !== undefined) patch.name = input.name?.trim() || null;
    if (input.department !== undefined) patch.department = input.department?.trim() || null;
    if (input.hsDutyKey !== undefined) {
      patch.hsDutyKey = input.hsDutyKey && isOrgHsDutyKey(input.hsDutyKey) ? input.hsDutyKey : null;
    }
    if (input.hsDuty !== undefined) patch.hsDuty = input.hsDuty?.trim() || null;
    if (input.userId !== undefined) {
      const member = await resolveMemberUserId(context.tenantId, input.userId);
      if (member && typeof member === "object" && "error" in member) {
        return { success: false, error: member.error };
      }
      patch.userId = typeof member === "string" ? member : null;
    }
    if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
    if (Object.prototype.hasOwnProperty.call(input, "parentId")) {
      if (input.parentId) {
        const parent = await loadOrgChartNode(input.parentId, context.tenantId);
        if (!parent) {
          return { success: false, error: "Parent role not found" };
        }
      }
      patch.parentId = input.parentId ?? null;
    }

    const node = await updateOrgChartNodeRecord(input.id, context.tenantId, patch);

    revalidateOrgChartPaths();
    return { success: true, data: node };
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error, "Could not update the organisation chart role") };
  }
}

export async function deleteOrgChartNode(id: string) {
  try {
    const context = await requirePermission("canManageUsers");

    const existing = await loadOrgChartNode(id, context.tenantId);
    if (!existing) {
      return { success: false, error: "Role not found" };
    }

    const childCount = await countChildOrgChartNodes(id, context.tenantId);
    if (childCount > 0) {
      await reparentOrgChartChildren(id, existing.parentId, context.tenantId);
    }

    await deleteOrgChartNodeRecord(id, context.tenantId);

    revalidateOrgChartPaths();
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error, "Could not delete the organisation chart role") };
  }
}

export async function seedMissingHsRoles() {
  try {
    const context = await requirePermission("canManageUsers");
    const nodes = await loadOrgChartNodes(context.tenantId);
    const coverage = assessOrgChartCoverage(nodes);
    if (coverage.absent.length === 0) {
      return { success: true, added: 0 };
    }

    const mdNode = nodes.find((node) => node.hsDutyKey === "md");
    let parentId = mdNode?.id ?? nodes.find((node) => !node.parentId)?.id ?? null;
    let added = 0;

    for (const key of coverage.absent) {
      const meta = ORG_HS_DUTY_BY_KEY[key];
      const created = await insertOrgChartNode({
        tenantId: context.tenantId,
        parentId: key === "md" ? null : parentId,
        title: meta.defaultTitle,
        name: null,
        hsDutyKey: key,
        hsDuty: meta.defaultDuty,
        sortOrder: nodes.length + added,
      });
      if (key === "md") {
        parentId = created.id;
      }
      added += 1;
    }

    revalidateOrgChartPaths();
    return { success: true, added };
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error, "Could not add typical health and safety roles") };
  }
}
