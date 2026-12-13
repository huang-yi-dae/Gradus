import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { learningRoutes, subtasks, tasks, type StepProgress } from "@/lib/db/schema";
import { executionFields, progressOf } from "./route-snapshot";

type Snapshot = typeof learningRoutes.$inferSelect;

function summarize(progress: StepProgress[]) {
  const completed = progress.filter((step) => step.completed);
  const feedback = { faster: 0, as_expected: 0, slower: 0, unanswered: 0 };
  for (const step of completed) feedback[step.timeFeedback ?? "unanswered"]++;
  return { total: progress.length, completed: completed.length, completionRate: completed.length / progress.length, feedback };
}

export function routeExecution(route: Snapshot, live: StepProgress[]) {
  const progress = route.finalProgress ?? (route.replacedBy ? null : live);
  // 旧版快照可能没有执行数据。不能把当前完成率套到同名或同样长的旧路线。
  const matched = progress?.length && progress[0].id === route.firstStepId && progress.length === route.steps.length
    && route.steps.every((step, i) => step.sortOrder === progress[i].sortOrder
      && (!step.id || step.id === progress[i].id)) ? progress : null;
  return {
    versionId: route.firstStepId,
    createdAt: route.createdAt,
    replacedAt: route.replacedAt,
    replacedBy: route.replacedBy,
    state: !matched ? "unknown" : route.finalProgress ? "replaced" : "current",
    summary: matched ? summarize(matched) : null,
    adjustments: route.adjustments,
    steps: route.steps.map((plan, i) => ({ plan, execution: matched?.[i] ?? null })),
  };
}

export async function routeHistory(userId: string, taskId: string) {
  return db.transaction(async (tx) => {
    // 和打卡、顺延、重排锁住同一条任务，避免跨版本拼接执行数据。
    const [owned] = await tx.select({ archivedAt: tasks.archivedAt }).from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId))).for("share");
    if (!owned) return null;
    const versions = await tx.select().from(learningRoutes).where(eq(learningRoutes.taskId, taskId))
      .orderBy(desc(learningRoutes.createdAt), learningRoutes.firstStepId);
    const current = progressOf(await tx.select(executionFields).from(subtasks).where(eq(subtasks.taskId, taskId)));
    return { archived: !!owned.archivedAt, versions: versions.map((version) => routeExecution(version, current)) };
  });
}
