export type KnowledgeAnswer = {
  correctIndex: number;
  chosenIndex: number;
};

export function scoreKnowledgeCheck(
  answers: readonly KnowledgeAnswer[],
  passMarkPercent = 80,
): { scorePercent: number; passed: boolean } {
  if (answers.length === 0) {
    return { scorePercent: 0, passed: false };
  }
  const correct = answers.filter((answer) => answer.chosenIndex === answer.correctIndex).length;
  const scorePercent = Math.round((correct / answers.length) * 100);
  return { scorePercent, passed: scorePercent >= passMarkPercent };
}

export type PreUseResult = "PASS" | "CONDITIONAL_PASS" | "FAIL" | "REQUIRES_REPAIR";

export function preUseOpensAction(result: PreUseResult): boolean {
  return result !== "PASS";
}

export function usersInDepartment<T extends { id: string; department: string | null }>(
  users: readonly T[],
  departmentName: string,
): string[] {
  const wanted = departmentName.trim().toLowerCase();
  if (!wanted) return [];
  return users.filter((user) => (user.department ?? "").trim().toLowerCase() === wanted).map((user) => user.id);
}
