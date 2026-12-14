import { and, count, eq, exists, isNull, notExists, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { subtasks, tasks, users } from "@/lib/db/schema";

export type PlanTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function withPlanCapacityLock<T>(userId: string, operation: (tx: PlanTransaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    // All requests that reserve a plan slot serialize across app instances.
    const [owner] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    if (!owner) throw new Error("Plan owner no longer exists");
    return operation(tx);
  });
}

/**
 * 正在占用的计划名额：未归档，且 either 还没有子任务（草稿）或仍有未完成步骤。
 * 已全部完成的计划即使还没手动归档，也不应继续占用同时进行的计划名额。
 */
export async function countPlansUsingCapacity(userId: string, executor: typeof db | PlanTransaction = db) {
  const anyStep = executor.select({ id: subtasks.id }).from(subtasks)
    .where(eq(subtasks.taskId, tasks.id));
  const incompleteStep = executor.select({ id: subtasks.id }).from(subtasks)
    .where(and(eq(subtasks.taskId, tasks.id), eq(subtasks.completed, false)));
  const [row] = await executor.select({ total: count() }).from(tasks)
    .where(and(
      eq(tasks.userId, userId),
      isNull(tasks.archivedAt),
      or(notExists(anyStep), exists(incompleteStep)),
    ));
  return row.total;
}
