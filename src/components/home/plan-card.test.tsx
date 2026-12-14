import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { PlanCard } from "./plan-card";

test("opens the plan detail and keeps filtered view and delete entries", () => {
  const task = {
    id: "task-1",
    title: "学习 Python",
    subtasks: [],
  } as TaskWithSubtasks;

  const markup = renderToStaticMarkup(
    <PlanCard
      task={task}
      onOpen={() => {}}
      onViewPlan={() => {}}
      onDelete={() => {}}
    />,
  );

  expect(markup).toContain("打开目标详情 学习 Python");
  expect(markup).toContain("查看阶梯");
  expect(markup).toContain("查看排期");
  expect(markup).toContain(">删除<");
  expect(markup).not.toContain("开始：今天");
});

test("已完结卡片整体变暗并保留归档入口", () => {
  const task = {
    id: "task-done",
    title: "已完成的 Python 计划",
    rawInput: "",
    tags: "[]",
    startDate: null,
    totalDays: 1,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    planningBrief: null,
    subtasks: [{
      id: "step-1",
      taskId: "task-done",
      title: "完成练习",
      completed: true,
      startDay: 0,
      sortOrder: 0,
      durationDays: 1,
      deepWorkHours: 1,
      bloomLevel: 1,
    }],
  } as TaskWithSubtasks;

  const markup = renderToStaticMarkup(
    <PlanCard task={task} onOpen={() => {}} onViewPlan={() => {}} onArchive={() => {}} />,
  );

  expect(markup).toContain("opacity-60");
  expect(markup).toContain("已完结");
  expect(markup).toMatch(/aria-label="[^"]*task-done|aria-label="[^"]*已完成的 Python 计划/);
});
