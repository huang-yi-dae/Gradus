import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import type { PlanTransaction } from "@/lib/db/queries/plan-capacity";
import { learningRoutes, subtasks, tasks, type Subtask, type StepProgress } from "@/lib/db/schema";

export const executionFields = {
  id: subtasks.id, sortOrder: subtasks.sortOrder, startDay: subtasks.startDay,
  completed: subtasks.completed, completedAt: subtasks.completedAt, timeFeedback: subtasks.timeFeedback,
  experience: subtasks.experience,
};

type ExecutionRow = Pick<Subtask, keyof typeof executionFields>;

function byStep(a: ExecutionRow, b: ExecutionRow) {
  return a.sortOrder - b.sortOrder || a.id.localeCompare(b.id);
}

export function progressOf(rows: ExecutionRow[]): StepProgress[] {
  return [...rows].sort(byStep).map(({ id, sortOrder, startDay, completed, completedAt, timeFeedback, experience }) => ({
    id, sortOrder, startDay, completed, completedAt: completed ? completedAt?.toISOString() ?? null : null,
    timeFeedback: completed ? timeFeedback : null,
    experience: completed ? experience : null,
  }));
}

export async function saveRouteSnapshot(userId: string, taskId: string, saved: Subtask[],
  connection: PlanTransaction | typeof db = db, previous: ExecutionRow[] = []) {
  const ordered = [...saved].sort(byStep);
  const firstStepId = ordered[0]?.id;
  if (!firstStepId || ordered.some((step) => step.taskId !== taskId)) return;
  const steps = ordered.map(({ id, sortOrder, title, topic, startDay, durationDays, deepWorkHours, bloomLevel, learningMethod }) =>
    ({ id, sortOrder, title, topic, startDay, durationDays, deepWorkHours, bloomLevel, learningMethod }));
  await connection.transaction(async (tx) => {
    const [owned] = await tx.select({ id: tasks.id }).from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId))).for("share");
    if (!owned) return;
    await tx.insert(learningRoutes).values({ firstStepId, taskId, steps, createdAt: sql`clock_timestamp()` }).onConflictDoNothing();
    const progress = progressOf(previous);
    if (!progress.length || progress[0].id === firstStepId) return;
    await tx.update(learningRoutes).set({
      finalProgress: progress, replacedBy: firstStepId, replacedAt: sql`clock_timestamp()`,
    }).where(and(eq(learningRoutes.taskId, taskId), eq(learningRoutes.firstStepId, progress[0].id),
      isNull(learningRoutes.replacedBy)));
  });
}

// 调用方持有本人计划的行锁。保存点隔离采集故障，主事务回滚时采集也回滚。
export async function replaceRouteSteps(tx: PlanTransaction, userId: string, taskId: string,
  rows: (typeof subtasks.$inferInsert)[]) {
  if (!rows.length || rows.some((row) => row.taskId !== taskId)) throw new Error("写入子任务计划失败");
  const [owned] = await tx.select({ id: tasks.id }).from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId), isNull(tasks.archivedAt))).for("update");
  if (!owned) throw new Error("计划不可修改");
  const previous = await tx.delete(subtasks).where(eq(subtasks.taskId, taskId)).returning(executionFields);
  const saved = await tx.insert(subtasks).values(rows).returning();
  if (!saved.length) throw new Error("写入子任务计划失败");
  await saveRouteSnapshot(userId, taskId, saved, tx, previous).catch(() => {
    console.warn("[routes] could not record plan execution");
  });
  return saved;
}

export async function recordScheduleChange(tx: PlanTransaction, step: Subtask, fromDay: number) {
  if (fromDay === step.startDay) return;
  const event = { stepId: step.id, fromDay, toDay: step.startDay, at: new Date().toISOString() };
  await tx.transaction(async (nested) => {
    const first = nested.select({ id: subtasks.id }).from(subtasks).where(eq(subtasks.taskId, step.taskId))
      .orderBy(subtasks.sortOrder, subtasks.id).limit(1);
    await nested.update(learningRoutes).set({
      adjustments: sql`${learningRoutes.adjustments} || ${JSON.stringify([event])}::jsonb`,
    }).where(and(eq(learningRoutes.taskId, step.taskId), eq(learningRoutes.firstStepId, first),
      isNull(learningRoutes.replacedBy)));
  }).catch(() => {
    console.warn("[routes] could not record schedule change");
  });
}
