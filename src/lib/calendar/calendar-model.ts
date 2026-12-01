import type { SubtaskWithTask } from "@/lib/api/tasks";
import { dailyHoursTotal } from "@/lib/workload";

const DAY = 86_400_000;
const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
});

function parseDateKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function calendarDateKey(value: string | Date): string | null {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return parseDateKey(value) ? value : null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const parts = Object.fromEntries(dateParts.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function shiftCalendarDay(date: string, delta: number): string | null {
  const base = parseDateKey(date);
  if (!base) return null;
  const result = new Date(base.getTime() + delta * DAY);
  return Number.isFinite(result.getTime()) ? result.toISOString().slice(0, 10) : null;
}

export function calendarRange(row: SubtaskWithTask): { start: string; end: string } | null {
  if (row.absoluteStart) {
    const start = calendarDateKey(row.absoluteStart);
    const end = row.absoluteEnd ? calendarDateKey(row.absoluteEnd) : start && shiftCalendarDay(start, row.durationDays - 1);
    return start && end && start <= end ? { start, end } : null;
  }
  if (!row.taskStartDate || !Number.isSafeInteger(row.startDay)) return null;
  const base = calendarDateKey(row.taskStartDate);
  const start = base && shiftCalendarDay(base, row.startDay);
  const end = start && shiftCalendarDay(start, Math.max(row.durationDays, 1) - 1);
  return start && end && start <= end ? { start, end } : null;
}

export interface CalendarCell {
  date: string;
  items: SubtaskWithTask[];
  totalHours: number;
}

export function buildCalendarMonth(rows: SubtaskWithTask[], month: string): CalendarCell[] {
  const start = parseDateKey(month + "-01");
  if (!start) return [];
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const ranges = rows.flatMap((row) => {
    const range = calendarRange(row);
    return range ? [{ row, ...range }] : [];
  });
  return Array.from({ length: (end.getTime() - start.getTime()) / DAY }, (_, offset) => {
    const date = new Date(start.getTime() + offset * DAY).toISOString().slice(0, 10);
    const items = ranges.filter((item) => item.start <= date && date <= item.end).map((item) => item.row);
    return { date, items, totalHours: dailyHoursTotal(items) };
  });
}
