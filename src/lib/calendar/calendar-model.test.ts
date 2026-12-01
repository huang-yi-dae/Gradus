import { expect, test } from "bun:test";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { buildCalendarMonth, calendarRange } from "./calendar-model";

test("跨月与长期项目只聚合到对应自然日，未排期不落格", () => {
  const span = { id: "long", absoluteStart: "2027-01-01", absoluteEnd: "2027-03-31", deepWorkHours: 0.5 } as SubtaskWithTask;
  const cross = { id: "cross", absoluteStart: "2027-01-31", absoluteEnd: "2027-02-02", deepWorkHours: 1 } as SubtaskWithTask;
  const undated = { id: "undated", taskStartDate: null } as SubtaskWithTask;
  const feb = buildCalendarMonth([span, cross, undated], "2027-02");
  expect(feb).toHaveLength(28);
  expect(feb[0]).toMatchObject({ date: "2027-02-01", items: [span, cross], totalHours: 1.5 });
  expect(feb[2].items).toEqual([span]);
  expect(buildCalendarMonth([span], "2027-03").at(-1)?.items).toEqual([span]);
  expect(calendarRange(undated)).toBeNull();
  expect(buildCalendarMonth([], "not-a-month")).toEqual([]);
});

test("日期按北京时间展示，后端可用同一计划起始日和偏移计算", () => {
  const row = { taskStartDate: "2027-01-01T16:00:00Z", startDay: 2, durationDays: 2 } as SubtaskWithTask;
  expect(calendarRange(row)).toEqual({ start: "2027-01-04", end: "2027-01-05" });
});
