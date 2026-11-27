"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createId } from "@/lib/ids";
import { scoreKnowledgeCheck } from "@/lib/knowledge-check";
import { getAuthContext } from "@/lib/server-authorization";
import { getAdminDb } from "@/lib/supabase/admin";

const questionSchema = z.object({
  courseKey: z.string().min(1),
  prompt: z.string().min(5),
  choices: z.array(z.string().min(1)).min(2).max(6),
  correctIndex: z.number().int().min(0),
});

export async function saveCourseQuestion(input: z.infer<typeof questionSchema>) {
  try {
    const auth = await getAuthContext();
    if (!auth) return { success: false as const, error: "Sign in required" };
    if (auth.role !== "ADMIN" && auth.role !== "HMS" && auth.role !== "LEDER") {
      return { success: false as const, error: "Only a manager can add a question" };
    }
    const validated = questionSchema.parse(input);
    if (validated.correctIndex >= validated.choices.length) {
      return { success: false as const, error: "The correct answer is out of range" };
    }
    const { error } = await getAdminDb().from("CourseQuestion").insert({
      id: createId(),
      tenantId: auth.tenantId,
      courseKey: validated.courseKey,
      prompt: validated.prompt,
      choices: validated.choices,
      correctIndex: validated.correctIndex,
    });
    if (error) throw { code: "QUESTION_FAILED", message: error.message };
    revalidatePath("/ansatt/opplaering/prove");
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not save the question") };
  }
}

const attemptSchema = z.object({
  courseKey: z.string().min(1),
  title: z.string().min(1),
  answers: z.array(z.object({ questionId: z.string(), chosenIndex: z.number().int().min(0) })).min(1),
});

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

export async function submitKnowledgeCheck(input: z.infer<typeof attemptSchema>) {
  try {
    const auth = await getAuthContext();
    if (!auth) return { success: false as const, error: "Sign in required" };
    const validated = attemptSchema.parse(input);
    const db = getAdminDb();
    const { data: questions, error } = await db
      .from("CourseQuestion")
      .select("id, correctIndex")
      .eq("tenantId", auth.tenantId)
      .eq("courseKey", validated.courseKey);
    if (error) throw { code: "QUESTIONS_FAILED", message: error.message };
    const byId = new Map((questions ?? []).map((row) => [String(row.id), Number(row.correctIndex)]));
    const scored = scoreKnowledgeCheck(
      validated.answers
        .filter((answer) => byId.has(answer.questionId))
        .map((answer) => ({ correctIndex: byId.get(answer.questionId) ?? -1, chosenIndex: answer.chosenIndex })),
    );
    const now = new Date().toISOString();
    await db.from("CourseAttempt").insert({
      id: createId(),
      tenantId: auth.tenantId,
      userId: auth.userId,
      courseKey: validated.courseKey,
      scorePercent: scored.scorePercent,
      passed: scored.passed,
      createdAt: now,
    });
    if (scored.passed) {
      await db.from("Training").insert({
        id: createId(),
        tenantId: auth.tenantId,
        userId: auth.userId,
        courseKey: validated.courseKey,
        title: validated.title,
        provider: "In-house",
        completedAt: now,
        effectiveness: `Knowledge check passed at ${scored.scorePercent}%`,
        evaluatedAt: now,
        createdById: auth.userId,
        createdAt: now,
        updatedAt: now,
      });
    }
    revalidatePath("/ansatt/opplaering");
    revalidatePath("/dashboard/training");
    return { success: true as const, ...scored };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not save the knowledge check") };
  }
}

const toolboxSchema = z.object({
  title: z.string().min(3),
  body: z.string().min(10),
  courseKey: z.string().min(1),
});

export async function signToolboxTalk(input: z.infer<typeof toolboxSchema>) {
  try {
    const auth = await getAuthContext();
    if (!auth) return { success: false as const, error: "Sign in required" };
    const validated = toolboxSchema.parse(input);
    const db = getAdminDb();
    const now = new Date().toISOString();
    const sessionId = createId();
    const { error } = await db.from("ToolboxSession").insert({
      id: sessionId,
      tenantId: auth.tenantId,
      title: validated.title,
      body: validated.body,
      createdById: auth.userId,
      createdAt: now,
    });
    if (error) throw { code: "TOOLBOX_FAILED", message: error.message };
    await db.from("ToolboxAttendance").insert({
      id: createId(),
      tenantId: auth.tenantId,
      sessionId,
      userId: auth.userId,
      signedAt: now,
    });
    await db.from("Training").insert({
      id: createId(),
      tenantId: auth.tenantId,
      userId: auth.userId,
      courseKey: validated.courseKey,
      title: validated.title,
      provider: "Toolbox talk",
      description: validated.body,
      completedAt: now,
      effectiveness: "Attended and signed the toolbox talk",
      createdById: auth.userId,
      createdAt: now,
      updatedAt: now,
    });
    revalidatePath("/ansatt/opplaering");
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, "Could not record the toolbox talk") };
  }
}
