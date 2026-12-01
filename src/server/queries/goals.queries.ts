import { getAdminDb } from "@/lib/supabase/admin";

export type GoalRow = {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  category: string;
  targetValue: number | null;
  currentValue: number | null;
  unit: string | null;
  baseline: number | null;
  year: number;
  quarter: number | null;
  startDate: string | null;
  deadline: string | null;
  ownerId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type GoalMeasurementRow = {
  id: string;
  goalId: string;
  tenantId: string;
  value: number;
  measurementDate: string;
  measurementType: string;
  comment: string | null;
  measuredById: string | null;
  source: string | null;
};

export type GoalActionRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
};

export type GoalUserOption = {
  id: string;
  name: string | null;
  email: string;
};

function throwQuery(code: string, message: string): never {
  throw { code, message };
}

export async function loadGoals(tenantId: string): Promise<GoalRow[]> {
  const { data, error } = await getAdminDb()
    .from("Goal")
    .select("*")
    .eq("tenantId", tenantId)
    .order("createdAt", { ascending: false });
  if (error) throwQuery("GOALS_LIST_FAILED", error.message);
  return (data ?? []) as GoalRow[];
}

export async function loadGoal(tenantId: string, goalId: string): Promise<GoalRow | null> {
  const { data, error } = await getAdminDb()
    .from("Goal")
    .select("*")
    .eq("tenantId", tenantId)
    .eq("id", goalId)
    .maybeSingle();
  if (error) throwQuery("GOAL_LOAD_FAILED", error.message);
  return (data as GoalRow | null) ?? null;
}

export async function loadGoalMeasurements(goalId: string): Promise<GoalMeasurementRow[]> {
  const { data, error } = await getAdminDb()
    .from("KpiMeasurement")
    .select("*")
    .eq("goalId", goalId)
    .order("measurementDate", { ascending: false });
  if (error) throwQuery("GOAL_MEASUREMENTS_FAILED", error.message);
  return (data ?? []) as GoalMeasurementRow[];
}

export async function loadGoalActions(tenantId: string, goalId: string): Promise<GoalActionRow[]> {
  const { data, error } = await getAdminDb()
    .from("Measure")
    .select("id, title, description, status")
    .eq("tenantId", tenantId)
    .eq("goalId", goalId)
    .order("createdAt", { ascending: false })
    .limit(5);
  if (error) throwQuery("GOAL_ACTIONS_FAILED", error.message);
  return (data ?? []) as GoalActionRow[];
}

export async function loadGoalUsers(tenantId: string): Promise<GoalUserOption[]> {
  const db = getAdminDb();
  const { data: memberships, error: membershipError } = await db
    .from("UserTenant")
    .select("userId")
    .eq("tenantId", tenantId);
  if (membershipError) throwQuery("GOAL_USERS_FAILED", membershipError.message);
  const userIds = ((memberships ?? []) as Array<{ userId: string }>).map((row) => row.userId);
  if (userIds.length === 0) return [];
  const { data, error } = await db
    .from("User")
    .select("id, name, email")
    .in("id", userIds)
    .order("name", { ascending: true });
  if (error) throwQuery("GOAL_USERS_FAILED", error.message);
  return (data ?? []) as GoalUserOption[];
}

export async function loadGoalOwner(ownerId: string): Promise<GoalUserOption | null> {
  const { data, error } = await getAdminDb()
    .from("User")
    .select("id, name, email")
    .eq("id", ownerId)
    .maybeSingle();
  if (error) throwQuery("GOAL_OWNER_FAILED", error.message);
  return (data as GoalUserOption | null) ?? null;
}
