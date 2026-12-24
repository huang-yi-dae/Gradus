import { describe, expect, test } from "bun:test";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { filterPlans } from "./filter-plans";

function makePlan(
  id: string,
  title: string,
  opts: { status?: string; tags?: string[]; subtasks?: Array<{ title: string; completed: boolean }> } = {},
): TaskWithSubtasks {
  return {
    id,
    title,
    rawInput: title,
    status: opts.status ?? "active",
    tags: JSON.stringify(opts.tags ?? []),
    subtasks: (opts.subtasks ?? []).map((s, i) => ({
      id: `${id}-s${i}`,
      title: s.title,
      completed: s.completed,
    })),
  } as TaskWithSubtasks;
}

describe("filterPlans", () => {
  const list = [
    makePlan("p1", "Python 数据分析", {
      tags: ["编程"],
      subtasks: [{ title: "清洗 Pandas 数据", completed: false }],
    }),
    makePlan("p2", "日语 N3 备考", {
      status: "done",
      tags: ["语言"],
      subtasks: [{ title: "助词总结", completed: true }],
    }),
  ];

  test("按状态筛选进行中与已完成计划", () => {
    expect(filterPlans(list, { query: "", status: "active" }).map((t) => t.id)).toEqual(["p1"]);
    expect(filterPlans(list, { query: "", status: "done" }).map((t) => t.id)).toEqual(["p2"]);
  });

  test("支持按标题、标签与子任务关键词实时搜索", () => {
    expect(filterPlans(list, { query: "pandas", status: "all" }).map((t) => t.id)).toEqual(["p1"]);
    expect(filterPlans(list, { query: "语言", status: "all" }).map((t) => t.id)).toEqual(["p2"]);
    expect(filterPlans(list, { query: "不存在", status: "all" })).toHaveLength(0);
  });
});
