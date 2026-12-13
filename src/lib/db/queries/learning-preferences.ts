import { and, eq, gte, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { learningRoutes, subtasks, tasks } from "@/lib/db/schema";
import { learningHints, learningSummary, type LearningSample } from "@/lib/learning-preferences";

export async function readLearningSummary(userId: string, now = new Date()) {
  const since = new Date(now.getTime() - 91 * 86400000);
  const current = await db.select({
    method: subtasks.learningMethod, startDate: tasks.startDate, startDay: subtasks.startDay, duration: subtasks.durationDays,
    completedAt: subtasks.completedAt, completed: subtasks.completed, experience: subtasks.experience,
    timeFeedback: subtasks.timeFeedback, id: subtasks.id,
  }).from(subtasks).innerJoin(tasks, eq(tasks.id, subtasks.taskId))
    .where(and(eq(tasks.userId, userId), or(gte(subtasks.completedAt, since),
      sql`${tasks.startDate} + (${subtasks.startDay} + ${subtasks.durationDays} - 1) * interval '1 day'
        between ${since.toISOString()}::timestamptz and ${now.toISOString()}::timestamptz`)));
  const samples: LearningSample[] = current.map((s) => ({
    method: s.method, experience: s.experience, timeFeedback: s.timeFeedback,
    completedAt: s.completed ? s.completedAt : null,
    due: s.startDate ? new Date(s.startDate.getTime() + (s.startDay + s.duration - 1) * 86400000) : null,
  }));
  // 已被重排替换的版本，只保留确实完成的样本。两次读取之间发生重排时按步骤 ID 去重。
  const seen = new Set(current.map((row) => row.id));
  const past = await db.select({ plan: learningRoutes.steps, progress: learningRoutes.finalProgress })
    .from(learningRoutes).innerJoin(tasks, eq(tasks.id, learningRoutes.taskId))
    .where(and(eq(tasks.userId, userId), gte(learningRoutes.replacedAt, since)));
  for (const { plan, progress } of past) {
    if (!progress) continue;
    const methods = new Map(plan.map((item) => [item.id, item.learningMethod]));
    for (const step of progress) {
      if (!step.completed || !step.completedAt || seen.has(step.id)) continue;
      seen.add(step.id);
      samples.push({ method: methods.get(step.id) ?? null, completedAt: new Date(step.completedAt),
        experience: step.experience ?? null, timeFeedback: step.timeFeedback, due: null });
    }
  }
  return learningSummary(samples, now);
}

export async function personalLearningHints(userId: string, now = new Date()) {
  return learningHints(await readLearningSummary(userId, now));
}
