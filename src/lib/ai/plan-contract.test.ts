import { expect, test } from "bun:test";
import { parseAnalyzePlan } from "./plan-contract";

const first = {
  title: "阅读类型系统入门", description: "写下三个例子", duration_days: 2, start_day: 0,
  bloom_level: 1, deep_work_hours: 1, resource_indices: [0],
};
const second = { ...first, title: "实现类型检查示例", start_day: 2, bloom_level: 3, deep_work_hours: 2 };
const context = { estimatedHours: 6, targetDays: 5, resourceCount: 1 };

test("接受结构完整的计划与围栏 JSON", () => {
  const raw = JSON.stringify({ subtasks: [first, second] });
  expect(parseAnalyzePlan("\x60\x60\x60json\n" + raw + "\n\x60\x60\x60", context).subtasks).toHaveLength(2);
});

test("优先级越界时归一化，不丢弃合法计划", () => {
  const raw = JSON.stringify({ subtasks: [
    { ...first, priority: 0 },
    { ...second, priority: "9" },
  ] });
  expect(parseAnalyzePlan(raw, context).subtasks.map((task) => task.priority)).toEqual([1, 5]);
});

test("缺字段、越界、时间倒退或工时过于机械时返回稳定错误", () => {
  const cases = [
    [], [{ ...first, title: "" }], [{ ...first, duration_days: 6 }], [first, { ...second, start_day: 0 }],
    [{ ...first, bloom_level: 7 }], [{ ...first, bloom_level: undefined }],
    [{ ...first, resource_indices: [1] }], [first, { ...second, deep_work_hours: 1 }],
  ];
  for (const subtasks of cases) {
    expect(() => parseAnalyzePlan(JSON.stringify({ subtasks }), context)).toThrow("INVALID_PLAN");
  }
});
