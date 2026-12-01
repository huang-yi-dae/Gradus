import { expect, test } from "bun:test";
import { buildPlanningBrief, needsClarification, planMilestones, requestedPlanDays, targetDayLimit, unansweredQuestions } from "./planning-brief";
import { validatePlanContract } from "./plan-contract";
import { VALIDATE_PROMPT } from "./prompts";

test("只有目标仍欠具体时才提两到四个澄清问题", () => {
  expect(needsClarification("想学编程")).toBe(true);
  expect(needsClarification("2027-05-01 雅思口语 7 分，当前 5.5，每周 6 小时")).toBe(false);
  const draft = buildPlanningBrief("想学编程", {}, { needs_clarification: true, questions: ["想完成什么？"] });
  const questions = unansweredQuestions(draft);
  expect(questions).toHaveLength(2);
  const answered = buildPlanningBrief("想学编程", draft, {}, Object.fromEntries(
    questions.map((question) => [question, "完成命令行工具，90 天计划，每周 6 小时"]),
  ));
  expect(unansweredQuestions(answered)).toEqual([]);
  expect(answered.weeklyHours).toBe(6);
  expect(requestedPlanDays("想学编程", answered)).toBe(90);
});

test("90 天计划符合时间预算并产出可以核对的里程碑", () => {
  const brief = buildPlanningBrief("90 天计划，每周 6 小时。2027-03-01", {}, {});
  expect(brief.targetDate).toBe("2027-03-01");
  const subtasks = Array.from({ length: 18 }, (_, index) => ({
    title: `练习 ${index + 1}`, description: "提交一份运行案例和复盘", duration_days: 5,
    start_day: index * 5, bloom_level: 2 + Math.floor(index / 9), deep_work_hours: index % 2 ? 1 : 0.75,
  }));
  expect(validatePlanContract({ subtasks }, { estimatedHours: 90 * 6 / 7, targetDays: 90 })).toEqual([]);
  const milestones = planMilestones(subtasks.map((item) => ({ title: item.title,
    description: item.description, startDay: item.start_day, durationDays: item.duration_days })));
  expect(milestones.at(-1)).toMatchObject({ startDay: 85, durationDays: 5, successCriteria: "提交一份运行案例和复盘" });
  expect(targetDayLimit("2026-12-02", brief.targetDate)).toBe(90);
  expect(VALIDATE_PROMPT).not.toMatch(/7-30 天|30 天内/);
});
