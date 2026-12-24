import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { subtasks, tasks } from "@/lib/db/schema";
import { getBeijingDateString } from "@/lib/membership/quota";
import type { UserStats } from "@/lib/api/user-stats";

const EMPTY_STATS: UserStats = {
  streak: 0,
  todayCount: 0,
  weekCount: 0,
  totalCompleted: 0,
  activeTaskCount: 0,
  learnDays: 0,
  totalGoals: 0,
};

/**
 * 查询用户学习统计（连续天数、今日完成、本周完成、累计完成、活跃任务数、目标总数）。
 * 仅发起 2 条并行 SQL（而非原先 4 条串行查询），显著降低远程数据库往返延迟。
 */
export async function getUserStatsByUser(userId: string): Promise<UserStats> {
  try {
    const [completedRows, taskCounts] = await Promise.all([
      db
        .select({
          completedAt: subtasks.completedAt,
        })
        .from(subtasks)
        .innerJoin(tasks, eq(subtasks.taskId, tasks.id))
        .where(and(eq(tasks.userId, userId), eq(subtasks.completed, true))),
      db
        .select({
          totalGoals: sql<number>`COUNT(*)::int`,
          activeTaskCount: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'active')::int`,
        })
        .from(tasks)
        .where(eq(tasks.userId, userId)),
    ]);

    const now = new Date();
    const todayStr = getBeijingDateString(now);

    const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);
    const weekStartMs = weekStart.getTime();

    const completedDates = new Set<string>();
    let todayCount = 0;
    let weekCount = 0;

    for (const row of completedRows) {
      if (!row.completedAt) continue;
      const d = getBeijingDateString(row.completedAt);
      completedDates.add(d);
      if (d === todayStr) todayCount++;
      if (new Date(row.completedAt).getTime() >= weekStartMs) weekCount++;
    }

    let streak = 0;
    const check = new Date(now);
    if (!completedDates.has(todayStr)) {
      check.setDate(check.getDate() - 1);
    }
    while (true) {
      const d = getBeijingDateString(check);
      if (!completedDates.has(d)) break;
      streak++;
      check.setDate(check.getDate() - 1);
    }

    return {
      streak,
      todayCount,
      weekCount,
      totalCompleted: completedRows.length,
      activeTaskCount: taskCounts[0]?.activeTaskCount ?? 0,
      learnDays: completedDates.size,
      totalGoals: taskCounts[0]?.totalGoals ?? 0,
    };
  } catch (err) {
    console.error("[stats]", err);
    return EMPTY_STATS;
  }
}
