import { expect, test } from "bun:test";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { buildTimelineSections } from "./timeline-sections";

function row(id: string, startDay: number, sortOrder: number, startDate: Date): SubtaskWithTask {
  return {
    id, taskId: "task-1", title: id, completed: false,
    startDay, durationDays: 1, sortOrder, taskStartDate: startDate.toISOString(),
  } as unknown as SubtaskWithTask;
}

test("后续分组按实际开始时间排序，不按子任务序号", () => {
  const base = new Date();
  const laterStart = new Date(base.getTime() + 20 * 86400000);
  const soonerStart = new Date(base.getTime() + 10 * 86400000);
  // 序号在前但开始更晚的排在后面，序号在后但开始更早的排在前面
  const rows = [
    row("late", 0, 0, laterStart),
    row("soon", 0, 5, soonerStart),
  ];
  const sections = buildTimelineSections(rows, (key) => key, "zh-CN");
  const later = sections.find((section) => section.key === "later");
  expect(later?.rows.map((r) => r.id)).toEqual(["soon", "late"]);
});
