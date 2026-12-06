import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { Subtask, Task } from "@/lib/db/schema";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { TaskDetailScreen } from "./task-detail-screen";
import { buildSubtaskViews } from "./subtask-view-model";

const noop = () => {};

function fixtureTask(archived: boolean): TaskWithSubtasks {
  const startDate = new Date("2026-12-01T00:00:00.000Z");
  const subtask = {
    id: "subtask-1",
    taskId: "task-1",
    title: "完成练习",
    description: null,
    durationDays: 1,
    startDay: 0,
    completed: false,
    sortOrder: 0,
    resources: null,
    topic: "编程",
    urgency: null,
    importance: null,
    keywords: null,
    completedAt: null,
    bloomLevel: 2,
    deepWorkHours: 1,
    createdAt: startDate,
  } satisfies Subtask;
  const task = {
    id: "task-1",
    userId: "user-1",
    title: "学习 TypeScript",
    rawInput: "学习 TypeScript",
    planningBrief: {},
    tags: JSON.stringify(["编程"]),
    startDate,
    status: archived ? "done" : "active",
    archivedAt: archived ? startDate : null,
    totalDays: 1,
    createdAt: startDate,
    updatedAt: startDate,
  } satisfies Task;
  return { ...task, subtasks: [subtask] };
}

function renderDetail(archived: boolean) {
  const task = fixtureTask(archived);
  const views = buildSubtaskViews(task.subtasks, task.startDate, 0);
  return renderToStaticMarkup(
    <TaskDetailScreen
      task={task}
      views={views}
      todayOffset={0}
      selectedId={subtaskId(task)}
      onSelect={noop}
      onClear={noop}
      onToggle={noop}
      onMarkDone={noop}
      onReopen={noop}
      onUpdateTags={noop}
    />,
  );
}

function subtaskId(task: TaskWithSubtasks) {
  return task.subtasks[0]?.id ?? null;
}

test("归档详情明确只读，不暴露会被服务端 409 拒绝的编辑入口", () => {
  const markup = renderDetail(true);

  expect(markup).toMatch(/归档计划 · 只读|Archived plan · Read only/);
  expect(markup).not.toContain("重新规划");
  expect(markup).not.toContain("标记完成");
  expect(markup).not.toContain("完成此项");
  expect(markup).not.toContain("点击预设快速打标");
  expect(markup).not.toContain('role="checkbox"');
});

test("活跃详情保留完成、重规划和标签编辑能力", () => {
  const markup = renderDetail(false);

  expect(markup).toContain("重新规划");
  expect(markup).toContain("标记完成");
  expect(markup).toContain("完成此项");
  expect(markup).toContain("点击预设快速打标");
  expect(markup).toContain('role="checkbox"');
});
