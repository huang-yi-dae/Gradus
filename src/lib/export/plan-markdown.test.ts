import { describe, expect, test } from "bun:test";
import type { Subtask, Task } from "@/lib/db/schema";
import { buildSubtaskViews } from "@/components/task/subtask-view-model";
import { formatPlanAsMarkdown } from "./plan-markdown";

describe("formatPlanAsMarkdown", () => {
  test("导出包含标题、复选框、排期、已核验资源与学习笔记的 Markdown", () => {
    const startDate = new Date("2026-12-24T00:00:00.000Z");
    const sub: Subtask = {
      id: "s1",
      taskId: "t1",
      title: "练习数据清洗",
      description: "掌握缺失值与重复值处理",
      durationDays: 2,
      startDay: 0,
      completed: true,
      sortOrder: 0,
      resources: JSON.stringify([
        { title: "Pandas 文档", url: "https://pandas.pydata.org", url_status: "verified" },
      ]),
      topic: "编程",
      urgency: null,
      importance: null,
      keywords: null,
      completedAt: startDate,
      timeFeedback: null,
      learningMethod: null,
      experience: null,
      bloomLevel: 3,
      deepWorkHours: 1.5,
      createdAt: startDate,
    };
    const task: Task = {
      id: "t1",
      userId: "u1",
      title: "Python 数据分析",
      rawInput: "Python 数据分析",
      planningBrief: {},
      tags: "[]",
      startDate,
      status: "active",
      archivedAt: null,
      totalDays: 2,
      createdAt: startDate,
      updatedAt: startDate,
    };

    const views = buildSubtaskViews([sub], startDate, 0);
    const md = formatPlanAsMarkdown({ ...task, subtasks: [sub] }, views, {
      s1: "记住 dropna 和 fillna 的区别",
    });

    expect(md).toContain("# Python 数据分析");
    expect(md).toContain("- [x] **练习数据清洗**");
    expect(md).toContain("记住 dropna 和 fillna 的区别");
    expect(md).toContain("掌握缺失值与重复值处理");
  });
});
