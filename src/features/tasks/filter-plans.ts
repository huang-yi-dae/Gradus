/**
 * 学习计划库实时搜索与状态筛选纯函数（支持按标题、目标原文、标签与子任务标题匹配）。
 */

import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { parseTaskTags } from "@/lib/task-tags";

export type PlanStatusFilter = "all" | "active" | "done";

export function isPlanCompleted(task: TaskWithSubtasks): boolean {
  if (task.status === "done") return true;
  const subs = task.subtasks ?? [];
  return subs.length > 0 && subs.every((s) => s.completed);
}

export function filterPlans(
  tasks: TaskWithSubtasks[],
  opts: { query: string; status: PlanStatusFilter },
): TaskWithSubtasks[] {
  const q = opts.query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (opts.status !== "all") {
      const done = isPlanCompleted(task);
      if (opts.status === "done" && !done) return false;
      if (opts.status === "active" && done) return false;
    }
    if (!q) return true;
    if (task.title.toLowerCase().includes(q)) return true;
    if (task.rawInput?.toLowerCase().includes(q)) return true;
    if (parseTaskTags(task.tags).some((tag) => tag.toLowerCase().includes(q))) return true;
    if ((task.subtasks ?? []).some((s) => s.title.toLowerCase().includes(q))) return true;
    return false;
  });
}
