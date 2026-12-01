"use server";

import { revalidatePath } from "next/cache";
import { getAdminDb } from "@/lib/supabase/admin";
import { getRequiredTenantContext } from "@/lib/tenant-context";
import { createId } from "@/lib/ids";
import { AuditLog } from "@/lib/audit-log";
import {
  createGoalSchema,
  updateGoalSchema,
  createMeasurementSchema,
  calculateStatus,
} from "@/features/goals/schemas/goal.schema";
import type { GoalRow } from "@/server/queries/goals.queries";

type GoalFailure = { success: false; error: string };
type GoalSuccess<T> = { success: true; data: T };

function failure(error: unknown, fallback: string): GoalFailure {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : fallback;
  return { success: false, error: message || fallback };
}

function toIso(value: Date | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return value.toISOString();
}

export async function getGoals(_tenantId: string) {
  try {
    const { tenantId } = await getRequiredTenantContext();
    const { data, error } = await getAdminDb()
      .from("Goal")
      .select("*")
      .eq("tenantId", tenantId)
      .order("createdAt", { ascending: false });
    if (error) return failure(error, "Could not load goals");
    return { success: true as const, data: (data ?? []) as GoalRow[] };
  } catch (error) {
    return failure(error, "Could not load goals");
  }
}

export async function getGoal(goalId: string) {
  try {
    const { tenantId } = await getRequiredTenantContext();
    const db = getAdminDb();
    const { data: goal, error } = await db
      .from("Goal")
      .select("*")
      .eq("id", goalId)
      .eq("tenantId", tenantId)
      .maybeSingle();
    if (error) return failure(error, "Could not load the goal");
    if (!goal) return { success: false as const, error: "Goal not found" };

    const { data: measurements, error: measurementError } = await db
      .from("KpiMeasurement")
      .select("*")
      .eq("goalId", goalId)
      .order("measurementDate", { ascending: false });
    if (measurementError) return failure(measurementError, "Could not load measurements");

    const { data: actions, error: actionError } = await db
      .from("Measure")
      .select("*")
      .eq("tenantId", tenantId)
      .eq("goalId", goalId)
      .order("createdAt", { ascending: false });
    if (actionError) return failure(actionError, "Could not load actions");

    return {
      success: true as const,
      data: { ...(goal as GoalRow), measurements: measurements ?? [], actions: actions ?? [] },
    };
  } catch (error) {
    return failure(error, "Could not load the goal");
  }
}

export async function createGoal(input: Record<string, unknown>): Promise<GoalSuccess<GoalRow> | GoalFailure> {
  try {
    const { userId, tenantId } = await getRequiredTenantContext();
    const validated = createGoalSchema.parse({
      ...input,
      tenantId,
      startDate: input.startDate ? new Date(String(input.startDate)) : undefined,
      deadline: input.deadline ? new Date(String(input.deadline)) : undefined,
    });

    const id = createId();
    const { data, error } = await getAdminDb()
      .from("Goal")
      .insert({
        id,
        tenantId,
        title: validated.title,
        description: validated.description ?? null,
        category: validated.category,
        targetValue: validated.targetValue ?? null,
        currentValue: validated.currentValue ?? 0,
        unit: validated.unit ?? null,
        baseline: validated.baseline ?? null,
        year: validated.year,
        quarter: validated.quarter ?? null,
        startDate: toIso(validated.startDate) ?? null,
        deadline: toIso(validated.deadline) ?? null,
        ownerId: validated.ownerId,
        status: validated.status,
      })
      .select("*")
      .single();
    if (error) return failure(error, "Could not create the goal");

    const goal = data as GoalRow;
    await AuditLog.log(tenantId, userId, "GOAL_CREATED", "Goal", goal.id, {
      title: goal.title,
      category: goal.category,
    });

    revalidatePath("/dashboard/goals");
    return { success: true as const, data: goal };
  } catch (error) {
    return failure(error, "Could not create the goal");
  }
}

export async function updateGoal(input: Record<string, unknown>): Promise<GoalSuccess<GoalRow> | GoalFailure> {
  try {
    const { userId, tenantId } = await getRequiredTenantContext();
    const validated = updateGoalSchema.parse({
      ...input,
      startDate: input.startDate ? new Date(String(input.startDate)) : undefined,
      deadline: input.deadline ? new Date(String(input.deadline)) : undefined,
    });

    const existing = await getAdminDb()
      .from("Goal")
      .select("id")
      .eq("id", validated.id)
      .eq("tenantId", tenantId)
      .maybeSingle();
    if (existing.error) return failure(existing.error, "Could not update the goal");
    if (!existing.data) return { success: false as const, error: "Goal not found" };

    const { id, startDate, deadline, ...rest } = validated;
    const { data, error } = await getAdminDb()
      .from("Goal")
      .update({
        ...rest,
        startDate: toIso(startDate),
        deadline: toIso(deadline),
        updatedAt: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("tenantId", tenantId)
      .select("*")
      .single();
    if (error) return failure(error, "Could not update the goal");

    const goal = data as GoalRow;
    await AuditLog.log(tenantId, userId, "GOAL_UPDATED", "Goal", goal.id, {
      title: goal.title,
    });

    revalidatePath("/dashboard/goals");
    revalidatePath(`/dashboard/goals/${goal.id}`);
    return { success: true as const, data: goal };
  } catch (error) {
    return failure(error, "Could not update the goal");
  }
}

export async function deleteGoal(goalId: string): Promise<{ success: true } | GoalFailure> {
  try {
    const { userId, tenantId } = await getRequiredTenantContext();
    const existing = await getAdminDb()
      .from("Goal")
      .select("id, title")
      .eq("id", goalId)
      .eq("tenantId", tenantId)
      .maybeSingle();
    if (existing.error) return failure(existing.error, "Could not delete the goal");
    if (!existing.data) return { success: false as const, error: "Goal not found" };

    const { error } = await getAdminDb()
      .from("Goal")
      .delete()
      .eq("id", goalId)
      .eq("tenantId", tenantId);
    if (error) return failure(error, "Could not delete the goal");

    await AuditLog.log(tenantId, userId, "GOAL_DELETED", "Goal", goalId, {
      title: (existing.data as { title: string }).title,
    });

    revalidatePath("/dashboard/goals");
    return { success: true as const };
  } catch (error) {
    return failure(error, "Could not delete the goal");
  }
}

export async function getGoalStats(_tenantId: string) {
  try {
    const { tenantId } = await getRequiredTenantContext();
    const { data, error } = await getAdminDb()
      .from("Goal")
      .select("status, category")
      .eq("tenantId", tenantId);
    if (error) return failure(error, "Could not load goal statistics");
    const goals = (data ?? []) as Array<{ status: string; category: string }>;
    const count = (status: string) => goals.filter((goal) => goal.status === status).length;
    const byCategory = (category: string) => goals.filter((goal) => goal.category === category).length;
    return {
      success: true as const,
      data: {
        total: goals.length,
        active: count("ACTIVE"),
        achieved: count("ACHIEVED"),
        atRisk: count("AT_RISK"),
        failed: count("FAILED"),
        byCategory: {
          QUALITY: byCategory("QUALITY"),
          HMS: byCategory("HMS"),
          ENVIRONMENT: byCategory("ENVIRONMENT"),
          CUSTOMER: byCategory("CUSTOMER"),
          EFFICIENCY: byCategory("EFFICIENCY"),
          FINANCE: byCategory("FINANCE"),
          COMPETENCE: byCategory("COMPETENCE"),
          OTHER: byCategory("OTHER"),
        },
      },
    };
  } catch (error) {
    return failure(error, "Could not load goal statistics");
  }
}

export async function createMeasurement(input: Record<string, unknown>): Promise<GoalSuccess<unknown> | GoalFailure> {
  try {
    const { userId, tenantId } = await getRequiredTenantContext();
    const validated = createMeasurementSchema.parse({
      ...input,
      measurementDate: new Date(String(input.measurementDate)),
    });
    const db = getAdminDb();
    const goalResult = await db
      .from("Goal")
      .select("id, targetValue, baseline, deadline, status")
      .eq("id", validated.goalId)
      .eq("tenantId", tenantId)
      .maybeSingle();
    if (goalResult.error) return failure(goalResult.error, "Could not record the measurement");
    if (!goalResult.data) return { success: false as const, error: "Goal not found" };
    const goal = goalResult.data as Pick<GoalRow, "id" | "targetValue" | "baseline" | "deadline" | "status">;

    const measurementId = createId();
    const inserted = await db
      .from("KpiMeasurement")
      .insert({
        id: measurementId,
        goalId: validated.goalId,
        tenantId,
        value: validated.value,
        measurementDate: validated.measurementDate.toISOString(),
        measurementType: validated.measurementType,
        comment: validated.comment ?? null,
        measuredById: validated.measuredById ?? null,
        source: validated.source ?? null,
      })
      .select("*")
      .single();
    if (inserted.error) return failure(inserted.error, "Could not record the measurement");

    const newStatus = calculateStatus(
      validated.value,
      goal.targetValue,
      goal.baseline,
      goal.deadline ? new Date(goal.deadline) : null,
    );
    const updated = await db
      .from("Goal")
      .update({
        currentValue: validated.value,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      })
      .eq("id", goal.id)
      .eq("tenantId", tenantId);
    if (updated.error) return failure(updated.error, "Could not record the measurement");

    await AuditLog.log(tenantId, userId, "MEASUREMENT_CREATED", "KpiMeasurement", measurementId, {
      goalId: goal.id,
      value: validated.value,
    });

    revalidatePath("/dashboard/goals");
    revalidatePath(`/dashboard/goals/${goal.id}`);
    return { success: true as const, data: inserted.data };
  } catch (error) {
    return failure(error, "Could not record the measurement");
  }
}

export async function deleteMeasurement(measurementId: string): Promise<{ success: true } | GoalFailure> {
  try {
    const { userId, tenantId } = await getRequiredTenantContext();
    const db = getAdminDb();
    const existing = await db
      .from("KpiMeasurement")
      .select("id, goalId, tenantId")
      .eq("id", measurementId)
      .maybeSingle();
    if (existing.error) return failure(existing.error, "Could not delete the measurement");
    const measurement = existing.data as { id: string; goalId: string; tenantId: string } | null;
    if (!measurement || measurement.tenantId !== tenantId) {
      return { success: false as const, error: "Measurement not found" };
    }

    const removed = await db.from("KpiMeasurement").delete().eq("id", measurementId).eq("tenantId", tenantId);
    if (removed.error) return failure(removed.error, "Could not delete the measurement");

    const latest = await db
      .from("KpiMeasurement")
      .select("value")
      .eq("goalId", measurement.goalId)
      .order("measurementDate", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest.error) return failure(latest.error, "Could not delete the measurement");

    const currentValue = latest.data ? (latest.data as { value: number }).value : 0;
    const updated = await db
      .from("Goal")
      .update({ currentValue, updatedAt: new Date().toISOString() })
      .eq("id", measurement.goalId)
      .eq("tenantId", tenantId);
    if (updated.error) return failure(updated.error, "Could not delete the measurement");

    await AuditLog.log(tenantId, userId, "MEASUREMENT_DELETED", "KpiMeasurement", measurementId, {
      goalId: measurement.goalId,
    });

    revalidatePath("/dashboard/goals");
    revalidatePath(`/dashboard/goals/${measurement.goalId}`);
    return { success: true as const };
  } catch (error) {
    return failure(error, "Could not delete the measurement");
  }
}

async function countRows(table: string, tenantId: string, column = "tenantId") {
  const { count, error } = await getAdminDb()
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(column, tenantId);
  if (error) throw { code: "GOAL_KPI_COUNT_FAILED", message: error.message };
  return count ?? 0;
}

export async function calculateAutomaticKPIs(_tenantId: string) {
  try {
    const { tenantId } = await getRequiredTenantContext();
    const [incidentCount, completedTrainings] = await Promise.all([
      countRows("Incident", tenantId),
      getAdminDb()
        .from("Training")
        .select("id", { count: "exact", head: true })
        .eq("tenantId", tenantId)
        .not("completedAt", "is", null)
        .then((result) => {
          if (result.error) throw { code: "GOAL_KPI_COUNT_FAILED", message: result.error.message };
          return result.count ?? 0;
        }),
    ]);

    const audits = await getAdminDb().from("Audit").select("id").eq("tenantId", tenantId);
    if (audits.error) return failure(audits.error, "Could not calculate KPIs");
    const auditIds = ((audits.data ?? []) as Array<{ id: string }>).map((audit) => audit.id);
    let openFindings = 0;
    if (auditIds.length > 0) {
      const findings = await getAdminDb()
        .from("AuditFinding")
        .select("id", { count: "exact", head: true })
        .in("auditId", auditIds)
        .neq("status", "VERIFIED");
      if (findings.error) return failure(findings.error, "Could not calculate KPIs");
      openFindings = findings.count ?? 0;
    }

    return {
      success: true as const,
      data: { incidentCount, completedTrainings, openFindings },
    };
  } catch (error) {
    return failure(error, "Could not calculate KPIs");
  }
}
