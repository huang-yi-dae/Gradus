"use client";

import type { SubtaskWithTask } from "@/lib/api/tasks";
import { buildCalendarMonth } from "@/lib/calendar/calendar-model";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { CalendarDayList } from "./calendar-day-list";

export function CalendarDayRoute({ date, rows, onOpen, onToday, onCalendar }: {
  date: string;
  rows: SubtaskWithTask[];
  onOpen: (row: SubtaskWithTask) => void;
  onToday: () => void;
  onCalendar: () => void;
}) {
  const day = buildCalendarMonth(rows, date.slice(0, 7)).find((cell) => cell.date === date);
  return (
    <section className="space-y-4 px-3 py-5 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading level={1} spec="page">今日路线</Heading>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={onCalendar}>返回日历</Button>
          <Button size="sm" variant="outline" onClick={onToday}>查看今天</Button>
        </div>
      </div>
      <Heading level={2} spec="sub" className="text-error">{date} · {day?.items.length ?? 0} 项</Heading>
      <CalendarDayList items={day?.items ?? []} onOpen={onOpen} emptyMessage="这一天没有安排。" />
    </section>
  );
}
