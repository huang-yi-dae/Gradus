import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { PlanCard } from "./plan-card";

test("opens the plan detail and keeps filtered view and delete entries", () => {
  const task = {
    id: "task-1",
    title: "学习 Python",
    subtasks: [{
      id: "step-1",
      taskId: "task-1",
      title: "完成练习",
      completed: false,
      startDay: 0,
      sortOrder: 0,
      durationDays: 1,
      deepWorkHours: 1,
      bloomLevel: 1,
    }],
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

test("没有子任务的计划显示未生成状态和重新生成入口", () => {
  const task = {
    id: "task-empty",
    title: "数据分析",
    rawInput: "一个月掌握数据分析",
    status: "active",
    planningBrief: {},
    tags: "[]",
    subtasks: [],
  } as unknown as TaskWithSubtasks;

  const markup = renderToStaticMarkup(
    <PlanCard
      task={task}
      onOpen={() => {}}
      onViewPlan={() => {}}
      onDelete={() => {}}
      onRetry={() => {}}
    />,
  );

  expect(markup).toContain("未生成计划");
  expect(markup).toContain("重新生成计划");
  expect(markup).not.toContain("查看阶梯");
  expect(markup).not.toContain("查看排期");
});

test("等待补充条件的草稿显示继续补充入口", () => {
  const task = {
    id: "task-draft",
    title: "学习 R 语言",
    rawInput: "学好 R",
    status: "draft",
    planningBrief: { clarification: { questions: ["每周能投入几小时？"], answers: {} } },
    tags: "[]",
    subtasks: [],
  } as unknown as TaskWithSubtasks;

  const markup = renderToStaticMarkup(
    <PlanCard
      task={task}
      onOpen={() => {}}
      onViewPlan={() => {}}
      onRetry={() => {}}
    />,
  );

  expect(markup).toContain("待补充目标");
  expect(markup).toContain("继续补充目标");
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
