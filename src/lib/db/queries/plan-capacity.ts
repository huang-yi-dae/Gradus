import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, users } from "@/lib/db/schema";

export type PlanTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function withPlanCapacityLock<T>(userId: string, operation: (tx: PlanTransaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    // All requests that reserve a plan slot serialize across app instances.
    const [owner] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    if (!owner) throw new Error("Plan owner no longer exists");
    return operation(tx);
  });
}

export async function countUnarchivedPlans(userId: string, executor: typeof db | PlanTransaction = db) {
  const [row] = await executor.select({ total: count() }).from(tasks)
    .where(and(eq(tasks.userId, userId), isNull(tasks.archivedAt)));
  return row.total;
}
