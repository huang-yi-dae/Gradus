import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { SubtaskLine } from "./subtask-line";

function row(patch: Partial<SubtaskWithTask> = {}): SubtaskWithTask {
  return {
    id: "s1",
    taskId: "t1",
    title: "写出第一个命令行小工具",
    description: null,
    durationDays: 3,
    startDay: 0,
    completed: false,
    sortOrder: 0,
    resources: null,
    topic: "编程",
    urgency: 3,
    importance: 3,
    keywords: null,
    completedAt: null,
    bloomLevel: 2,
    deepWorkHours: 4,
    createdAt: "2026-01-01T00:00:00.000Z",
    taskTitle: "计划",
    taskRawInput: null,
    taskTags: "[]",
    taskStartDate: null,
    taskStatus: "active",
    taskCreatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  } as SubtaskWithTask;
}

test("今日任务右侧层级与工时有内缩、字号不小于正文小号", () => {
  const markup = renderToStaticMarkup(
    <SubtaskLine row={row()} state="todo" onOpen={() => {}} onSelect={() => {}} onToggle={() => {}} />,
  );
  expect(markup).toContain("pl-4");
  expect(markup).toContain("pr-4");
  expect(markup).toContain("text-body-sm");
  expect(markup).toContain(" whitespace-nowrap");
  expect(markup).not.toContain("text-caption");
});
