import { and, count, eq, sql } from "drizzle-orm";
import { subtasks, tasks } from "@/lib/db/schema";
import { checkTaskCreationQuota } from "@/lib/membership/quota";
import { memStore } from "../memory-store";
import { withPlanCapacityLock, type PlanTransaction } from "./plan-capacity";

export function ownedPlan(taskId: string, userId: string) {
  return and(eq(tasks.id, taskId), eq(tasks.userId, userId));
}

export function isPlanId(value: string): boolean {
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function lockOwnedPlan(tx: PlanTransaction, taskId: string, userId: string) {
  const [task] = await tx.select({ archivedAt: tasks.archivedAt }).from(tasks)
    .where(ownedPlan(taskId, userId)).for("update");
  return task;
}

export async function setPlanArchived(userId: string, taskId: string, archive: boolean) {
  const result = await withPlanCapacityLock(userId, async (tx) => {
    // Step edits and plan replacement acquire the same parent row lock first.
    const task = await lockOwnedPlan(tx, taskId, userId);
    if (!task) return { kind: "not_found" } as const;
    if (Boolean(task.archivedAt) === archive) {
      return { kind: "ok", archivedAt: task.archivedAt } as const;
    }

    if (archive) {
      const [progress] = await tx.select({
        total: count(),
        incomplete: sql<number>`count(*) filter (where not ${subtasks.completed})::int`,
      }).from(subtasks).where(eq(subtasks.taskId, taskId));
      if (progress.total === 0 || progress.incomplete > 0) return { kind: "incomplete" } as const;
    } else {
      const quota = await checkTaskCreationQuota(userId, tx);
      if (!quota.allowed) return { kind: "limit", current: quota.current, limit: quota.limit } as const;
    }

    const archivedAt = archive ? new Date() : null;
    await tx.update(tasks).set({ archivedAt, updatedAt: new Date() }).where(ownedPlan(taskId, userId));
    return { kind: "ok", archivedAt } as const;
  });
  if (result.kind === "ok") memStore.tasks.delete(taskId);
  return result;
}
