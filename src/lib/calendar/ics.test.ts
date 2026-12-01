import { expect, test } from "bun:test";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { buildCalendarIcs } from "./ics";

test("导出全天事件，使用独占结束日和稳定 UID，按 UTF-8 字节折行", () => {
  const row = { id: "internal-row-id", title: "学习,计划\n复盘;" + "复盘".repeat(50), absoluteStart: "2027-01-31",
    absoluteEnd: "2027-02-01" } as SubtaskWithTask;
  const ics = buildCalendarIcs([row], new Date("2026-12-02T00:00:00Z"));
  expect(ics.replace(/\r\n /g, "")).toContain("SUMMARY:学习\\,计划\\n复盘\\;");
  expect(ics).toContain("DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270202");
  expect(ics).toContain("DTSTAMP:20261202T000000Z");
  expect(ics.endsWith("\r\n")).toBe(true);
  expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  expect(ics.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  expect(ics).not.toContain("internal-row-id");
  const uid = (content: string) => content.match(/UID:[^\r]+/)?.[0];
  expect(uid(ics)).toEqual(uid(buildCalendarIcs([{ ...row, title: "新标题" }])));
  expect(buildCalendarIcs([row, { id: "undated" } as SubtaskWithTask]).match(/BEGIN:VEVENT/g)).toHaveLength(1);
});
