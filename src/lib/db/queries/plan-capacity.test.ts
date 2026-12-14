import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { subtasks, tasks, users } from "@/lib/db/schema";
import { countPlansUsingCapacity } from "./plan-capacity";

test.skipIf(process.env.GRADUS_PLANNING_INTEGRATION !== "1")(
  "已完成与已归档计划不占容量，草稿和进行中计划仍占容量",
  async () => {
    const userId = crypto.randomUUID();
    const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    try {
      await db.insert(users).values({ id: userId });
      await db.insert(tasks).values([
        { id: ids[0], userId, title: "草稿" },
        { id: ids[1], userId, title: "进行中" },
        { id: ids[2], userId, title: "已完结" },
        { id: ids[3], userId, title: "已归档", archivedAt: new Date() },
      ]);
      await db.insert(subtasks).values([
        { taskId: ids[1], title: "未完成", completed: false, sortOrder: 0 },
        { taskId: ids[2], title: "已完成", completed: true, sortOrder: 0 },
        { taskId: ids[3], title: "归档里的未完成", completed: false, sortOrder: 0 },
      ]);
      expect(await countPlansUsingCapacity(userId)).toBe(2);
    } finally {
      await db.delete(subtasks).where(eq(subtasks.taskId, ids[1]));
      await db.delete(subtasks).where(eq(subtasks.taskId, ids[2]));
      await db.delete(subtasks).where(eq(subtasks.taskId, ids[3]));
      await db.delete(tasks).where(eq(tasks.userId, userId));
      await db.delete(users).where(eq(users.id, userId));
    }
  },
);
