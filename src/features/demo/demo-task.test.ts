import { expect, test } from "bun:test";
import { deriveReviewHints } from "@/components/home/ai-review-hints";
import type { AnalysisEntry } from "@/components/home/analysis-types";
import { createDemoTask, DEMO_TASK_ID, replanDemoTask } from "./demo-task";

function entry(task: ReturnType<typeof createDemoTask>): AnalysisEntry {
  return {
    taskId: DEMO_TASK_ID,
    taskTitle: task.title,
    rawInput: task.rawInput,
    stream: { phase: "done", label: "", errorMsg: "" },
    task,
  };
}

test("演示计划初始只有一条日均工时建议，重排后建议消失", () => {
  const task = createDemoTask("u");
  expect(deriveReviewHints(entry(task)).map((hint) => hint.id)).toEqual(["daily-load"]);

  const replanned = replanDemoTask(task);
  expect(deriveReviewHints(entry(replanned))).toEqual([]);
  expect(replanned.totalDays).toBeGreaterThan(task.totalDays);
  for (const subtask of replanned.subtasks) {
    expect(subtask.deepWorkHours ?? 0).toBeLessThanOrEqual(4);
  }
});

test("重排只改排期与工时，层级、资源与完成状态保持不变", () => {
  const task = createDemoTask("u");
  const replanned = replanDemoTask(task);
  expect(replanned.subtasks.map((s) => s.id)).toEqual(task.subtasks.map((s) => s.id));
  expect(replanned.subtasks.map((s) => s.bloomLevel)).toEqual(task.subtasks.map((s) => s.bloomLevel));
  expect(replanned.subtasks.map((s) => s.completed)).toEqual(task.subtasks.map((s) => s.completed));
  expect(replanned.subtasks[1].resources).toBe(task.subtasks[1].resources);
  // 排期不重叠：每条的起始日等于上一条的结束日 + 1
  let cursor = 0;
  for (const subtask of replanned.subtasks) {
    expect(subtask.startDay).toBe(cursor);
    cursor += subtask.durationDays ?? 1;
  }
});
