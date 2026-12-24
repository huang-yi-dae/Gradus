/**
 * 将单个学习计划导出为干净的 Markdown（适配 Obsidian / Notion / GitHub），
 * 包含任务概览、全部子任务勾选框、排期、说明、已核验资源链接以及本地学习笔记。
 */

import type { TaskWithSubtasks } from "@/lib/api/tasks";
import type { SubtaskView } from "@/components/task/subtask-view-model";
import { planRangeLabel } from "@/components/task/task-dates";

export function formatPlanAsMarkdown(
  task: TaskWithSubtasks,
  views: SubtaskView[],
  notesBySubtaskId: Record<string, string> = {},
): string {
  const completedCount = task.subtasks.filter((s) => s.completed).length;
  const totalCount = task.subtasks.length;
  const range = planRangeLabel(task.startDate, task.totalDays, task.createdAt);

  const lines: string[] = [
    `# ${task.title}`,
    "",
    `- **进度**：${completedCount} / ${totalCount} 项`,
    `- **排期**：${range}`,
    "",
    "## 子任务清单",
    "",
  ];

  for (const v of views) {
    const mark = v.subtask.completed ? "x" : " ";
    const meta = [v.schedule, v.bloom].filter(Boolean).join(" · ");
    lines.push(`- [${mark}] **${v.subtask.title}**${meta ? `（${meta}）` : ""}`);
    if (v.subtask.description) {
      lines.push(`  - ${v.subtask.description.replace(/\s+/g, " ").trim()}`);
    }
    for (const res of v.resources) {
      if (res.url && res.verified) {
        lines.push(`  - 资源：[${res.title}](${res.url})`);
      }
    }
    const note = notesBySubtaskId[v.subtask.id]?.trim();
    if (note) {
      lines.push(`  - 笔记：${note.replace(/\r?\n/g, " / ")}`);
    }
  }

  return `${lines.join("\n")}\n`;
}
