import { describe, expect, test, beforeEach } from "bun:test";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import {
  __resetReviewLogForTests,
  computeDueReviews,
  getReviewLogSnapshot,
  markSubtaskReviewed,
} from "./spaced-review";

const DAY = 24 * 60 * 60 * 1000;

function makeRow(id: string, completed: boolean, completedAt: Date | null): SubtaskWithTask {
  return {
    id,
    taskId: "task-1",
    title: `子任务 ${id}`,
    description: null,
    durationDays: 1,
    startDay: 0,
    completed,
    sortOrder: 0,
    resources: null,
    topic: null,
    urgency: null,
    importance: null,
    keywords: null,
    completedAt,
    timeFeedback: null,
    learningMethod: null,
    experience: null,
    bloomLevel: 2,
    deepWorkHours: 1,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    taskTitle: "学习计划",
    taskRawInput: null,
    taskTags: null,
    taskStartDate: null,
    taskStatus: "active",
    taskCreatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };
}

describe("spaced review engine", () => {
  const now = new Date("2026-12-24T12:00:00.000Z").getTime();

  beforeEach(() => {
    __resetReviewLogForTests();
  });

  test("完成满 1 天后浮现第 1 轮复习，未完成或刚完成不触发", () => {
    const rows = [
      makeRow("pending", false, null),
      makeRow("fresh", true, new Date(now - 6 * 60 * 60 * 1000)),
      makeRow("due-1d", true, new Date(now - 2 * DAY)),
    ];
    const due = computeDueReviews(rows, {}, now);
    expect(due.map((d) => d.row.id)).toEqual(["due-1d"]);
    expect(due[0].intervalDays).toBe(1);
    expect(due[0].overdueDays).toBe(1);
  });

  test("标记已回顾后进入第 3 天周期，3 天后再次到期", () => {
    const row = makeRow("r1", true, new Date(now - 2 * DAY));
    markSubtaskReviewed("r1", now);

    expect(computeDueReviews([row], getReviewLogSnapshot(), now + 2 * DAY)).toHaveLength(0);
    const dueAt3d = computeDueReviews([row], getReviewLogSnapshot(), now + 3 * DAY);
    expect(dueAt3d).toHaveLength(1);
    expect(dueAt3d[0].intervalDays).toBe(3);
  });
});
