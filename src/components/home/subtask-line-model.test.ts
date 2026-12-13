import { expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TimelineGanttRow } from "./timeline-gantt-row";
import { SubtaskLine } from "./subtask-line";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { bloomOf } from "@/components/home/subtask-line-model";
import { levelGroupsOf } from "@/components/home/steps-level-model";

function row(patch: Partial<SubtaskWithTask>): SubtaskWithTask {
  return {
    id: "s1",
    taskId: "t1",
    title: "子任务",
    description: null,
    durationDays: 1,
    startDay: 0,
    completed: false,
    sortOrder: 0,
    resources: null,
    topic: null,
    urgency: null,
    importance: null,
    keywords: null,
    completedAt: null,
    bloomLevel: null,
    deepWorkHours: null,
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

/** FB-01：认知层级判定必须是单一真相源 */
test("bloomLevel 存在时无视 urgency（urgency 是任务级共享分数）", () => {
  const r = row({ bloomLevel: 2, urgency: 4 });
  const { level, known } = bloomOf(r);
  expect(level).toBe(2);
  expect(known).toBe(true);

  const high = row({ bloomLevel: 5, urgency: 4 });
  expect(bloomOf(high).level).toBe(5);
});

test("bloomLevel 缺失时标记为未标注，不再假装一个层级", () => {
  const { known, level } = bloomOf(row({ bloomLevel: null, urgency: 4 }));
  expect(known).toBe(false);
  expect(level).toBe(3);
  expect(bloomOf(row({ bloomLevel: 2.5 })).known).toBe(false);
  expect(bloomOf(row({ bloomLevel: null, urgency: null })).known).toBe(false);
});

test("天梯分组层级与卡片标签层级始终一致", () => {
  const rows = [
    row({ id: "a", bloomLevel: 2 }),
    row({ id: "b", bloomLevel: 2 }),
    row({ id: "c", bloomLevel: 3 }),
    row({ id: "d", bloomLevel: null, urgency: 4 }),
  ];
  const groups = levelGroupsOf(rows);
  const grouped = groups.flatMap((g) => g.items);
  for (const item of grouped) {
    const group = groups.find((g) => g.items.includes(item));
    expect(group?.level).toBe(bloomOf(item).level);
  }
  // 未标注层级的子任务不进任何台阶
  expect(grouped.map((i) => i.id)).not.toContain("d");
  expect(groups.find((g) => g.level === 2)?.totalCount).toBe(2);
  expect(groups.find((g) => g.level === 3)?.totalCount).toBe(1);
});

test("今日六任务在行、详情与天梯之间保持 L2/L2/L3/L4/L4/L5", () => {
  const rows = [2, 2, 3, 4, 4, 5].map((bloomLevel, index) => row({
    id: `level-${index}`, title: `任务 ${index + 1}`, bloomLevel, urgency: 3, startDay: index,
  }));
  const groups = levelGroupsOf(rows);
  expect(groups.filter((group) => group.totalCount > 0).map((group) => group.level)).toEqual([2, 3, 4, 5]);
  expect(groups.filter((group) => group.totalCount > 0).map((group) => group.totalCount)).toEqual([2, 1, 2, 1]);
  for (const item of rows) {
    const expected = item.bloomLevel!;
    expect(bloomOf(item).level).toBe(expected);
    expect(levelGroupsOf(rows).find((group) => group.items.includes(item))?.level).toBe(expected);
    const line = renderToStaticMarkup(createElement(SubtaskLine, {
      row: item, state: "todo", onOpen() {}, onSelect() {}, onToggle() {},
    }));
    // 层级标签随界面语言变化（英文 `L2 `、中文「第 2 阶」），两种写法都必须与 bloomOf 一致。
    expect(line.includes(`L${expected} `) || line.includes(`第 ${expected} 阶`)).toBe(true);
    // 详情弹窗同样直接调用 bloomOf，不再维护第二套 urgency 兜底。
    expect(bloomOf(item).config.name).toBe(groups.find((group) => group.items.includes(item))?.config.name);
  }
});

test("无认知层级的排期行显示未标注并提供可访问的提示", () => {
  const html = renderToStaticMarkup(createElement(TimelineGanttRow, {
    item: row({ bloomLevel: null, urgency: 4 }), dayCount: 1, todayIdx: 0, startIdx: 0,
    duration: 1, zebra: false, labelWidth: 144, onSelectSubtask() {}, onToggleSubtask() {},
  }));
  expect(html).toContain("层级未标注");
  expect(html).not.toContain("L3 应用");
  expect(html).not.toContain("L1 识记");
});
