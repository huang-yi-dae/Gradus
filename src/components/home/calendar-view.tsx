"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { toast } from "sonner";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { downloadCalendar } from "@/lib/api/calendar";
import { buildCalendarMonth, calendarDateKey, calendarRange } from "@/lib/calendar/calendar-model";
import { chinaToday } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/utils/utils";
import { CalendarDayList } from "./calendar-day-list";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

export function CalendarView({ rows, selectedDate, onSelectDate, onOpen }: {
  rows: SubtaskWithTask[];
  selectedDate?: string | null;
  onSelectDate: (date: string) => void;
  onOpen: (row: SubtaskWithTask) => void;
}) {
  const zh = useChinese();
  const today = calendarDateKey(chinaToday())!;
  const [month, setMonth] = useState((selectedDate ?? today).slice(0, 7));
  const [downloading, setDownloading] = useState(false);
  const cells = buildCalendarMonth(rows, month);
  const current = cells.find((day) => day.date === (selectedDate ?? today));
  const unscheduled = rows.filter((row) => !calendarRange(row));
  const weekOffset = (new Date(month + "-01T00:00:00Z").getUTCDay() + 6) % 7;

  function moveMonth(delta: number) {
    const date = new Date(month + "-01T00:00:00Z");
    date.setUTCMonth(date.getUTCMonth() + delta);
    setMonth(date.toISOString().slice(0, 7));
  }

  async function exportIcs() {
    setDownloading(true);
    try { await downloadCalendar(); }
    catch { toast.error("暂时无法导出日历，请稍后重试。"); }
    finally { setDownloading(false); }
  }

  return (
    <section className="space-y-4 px-3 py-5 sm:px-8" aria-label="学习月历">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading level={1} spec="page">学习日历</Heading>
        <Button size="sm" variant="outline" disabled={downloading} onClick={exportIcs}>
          <Download size={14} /> {zh ? "导出日历" : "导出 ICS"}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon-sm" aria-label="上一月" onClick={() => moveMonth(-1)}><ChevronLeft /></Button>
        <Heading level={2} spec="sub">{month}</Heading>
        <Button variant="outline" size="icon-sm" aria-label="下一月" onClick={() => moveMonth(1)}><ChevronRight /></Button>
        <Button variant="ghost" size="sm" onClick={() => setMonth(today.slice(0, 7))}>今天</Button>
        <span className="text-body-sm text-text-2">北京时间</span>
      </div>
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
        {WEEKDAYS.map((day) => <span key={day} className="text-center text-caption text-text-2">{day}</span>)}
        {cells.map(({ date, items, totalHours }, index) => (
          <Button key={date} variant="outline" size="sm" aria-current={date === today ? "date" : undefined}
            aria-pressed={date === current?.date}
            aria-label={`${date}，${items.length} 项${items.length ? `，${totalHours} 小时` : ""}`}
            className={cn("min-h-12 min-w-0 flex-col gap-0.5 px-0",
              date === current?.date && "border-error text-error")}
            style={index === 0 ? { gridColumnStart: weekOffset + 1 } : undefined}
            onClick={() => onSelectDate(date)}>
            <span>{Number(date.slice(-2))}</span>
            {items.length > 0 && <span className="text-2xs">{items.length} 项</span>}
          </Button>
        ))}
      </div>
      {current && (
        <div className="space-y-2">
          <Heading level={2} spec="sub">{current.date} · {current.items.length} 项</Heading>
          <CalendarDayList items={current.items} onOpen={onOpen} emptyMessage="这一天没有安排。" />
        </div>
      )}
      {unscheduled.length > 0 && (
        <div className="space-y-2">
          <Heading level={2} spec="sub">未排期</Heading>
          <CalendarDayList items={unscheduled} onOpen={onOpen} emptyMessage="" />
        </div>
      )}
    </section>
  );
}
