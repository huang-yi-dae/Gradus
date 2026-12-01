import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { CalendarDayRoute } from "./calendar-day-route";
import { CalendarView } from "./calendar-view";

test("月历显示日期计数、每日清单和未排期资源，今日路线聚焦选中日期", () => {
  const rows = [
    { id: "1", title: "Python 练习", taskTitle: "入门计划", absoluteStart: "2027-01-31",
      absoluteEnd: "2027-02-01", deepWorkHours: 1 } as SubtaskWithTask,
    { id: "2", title: "未安排的练习", taskTitle: "入门计划", taskStartDate: null } as SubtaskWithTask,
  ];
  const noop = () => {};
  const month = renderToStaticMarkup(<CalendarView rows={rows} selectedDate="2027-02-01" onSelectDate={noop} onOpen={noop} />);
  expect(month).toContain("2027-02-01，1 项，1 小时");
  expect(month).toContain("未安排的练习");
  expect(month).toContain("导出 ICS");
  const day = renderToStaticMarkup(<CalendarDayRoute date="2027-02-01" rows={rows} onOpen={noop}
    onToday={noop} onCalendar={noop} />);
  expect(day).toContain("今日路线");
  expect(day).toContain("Python 练习");
  expect(day).not.toContain("未安排的练习");
});
