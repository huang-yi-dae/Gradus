"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { Eyebrow } from "@/components/ui/eyebrow";
import { LaterScheduleRow } from "./later-schedule-row";
import { SubtaskLine, lineStateOf } from "./subtask-line";
import type { TimelineSection } from "./timeline-sections";
import type { SubtaskScrollRequest } from "./use-home-overlays";

type Item =
  | { type: "empty"; key: "empty" }
  | { type: "heading"; key: string; section: TimelineSection }
  | { type: "today" | "later"; key: string; row: SubtaskWithTask };

interface Props {
  today: SubtaskWithTask[];
  laterSections: TimelineSection[];
  emptyToday: ReactNode;
  scrollRequest: SubtaskScrollRequest | null;
  activeSubtaskId: string | null;
  focusedTaskId: string | null;
  highlightedSubtaskId: string | null;
  onOpen: (row: SubtaskWithTask) => void;
  onSelect: (row: SubtaskWithTask) => void;
  onToggle: (row: SubtaskWithTask, event: React.MouseEvent) => void;
  onSkip: (row: SubtaskWithTask, event: React.MouseEvent) => void;
  onPostpone: (row: SubtaskWithTask, event: React.MouseEvent) => void;
}

export function TodayRouteList({
  today, laterSections, emptyToday, scrollRequest, activeSubtaskId, focusedTaskId,
  highlightedSubtaskId, onOpen, onSelect, onToggle, onSkip, onPostpone,
}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const items = useMemo(() => {
    const entries: Item[] = today.map(row => ({ type: "today", key: row.id, row }));
    if (!entries.length) entries.push({ type: "empty", key: "empty" });
    for (const section of laterSections) {
      if (!section.rows.length) continue;
      entries.push({ type: "heading", key: `heading-${section.key}`, section });
      for (const row of section.rows) entries.push({ type: "later", key: row.id, row });
    }
    return entries;
  }, [today, laterSections]);
  const getItemKey = useCallback((index: number) => items[index].key, [items]);
  const focusedIndex = focusedKey === null ? -1 : items.findIndex(item => item.key === focusedKey);

  // eslint-disable-next-line react-hooks/incompatible-library
  const list = useVirtualizer({
    count: items.length,
    getScrollElement: () => viewport.current,
    getItemKey,
    estimateSize: index => ({ empty: 160, heading: 96, today: 81, later: 65 })[items[index].type],
    overscan: 3,
    rangeExtractor: range => {
      const visible = defaultRangeExtractor(range);
      return focusedIndex < 0 || visible.includes(focusedIndex)
        ? visible : [...visible, focusedIndex].sort((a, b) => a - b);
    },
  });

  const revealTask = useEffectEvent((request: SubtaskScrollRequest) => {
    const index = items.findIndex(item => item.key === request.id);
    if (index < 0) return;
    const bounds = viewport.current?.getBoundingClientRect();
    if (bounds && (bounds.top >= window.innerHeight || bounds.bottom <= 0)) {
      viewport.current?.scrollIntoView({ block: "nearest" });
    }
    list.scrollToIndex(index, { align: request.align });
  });

  useEffect(() => {
    if (scrollRequest) revealTask(scrollRequest);
  }, [scrollRequest]);

  const renderItem = (item: Item) => {
    if (item.type === "empty") return emptyToday;
    if (item.type === "heading") {
      const { section } = item;
      return (
        <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pt-8 pb-3">
          <div className="min-w-0">
            <Eyebrow>{section.rows.length} 项</Eyebrow>
            <h3 className="mt-1.5 font-chromatic text-title-lg leading-tight text-ink">{section.label}</h3>
          </div>
          <span className="pb-1 text-body-sm text-text-2">{section.sublabel}</span>
        </div>
      );
    }

    const { row } = item;
    const selected = focusedTaskId === row.taskId;
    const active = activeSubtaskId === row.id;
    const highlighted = highlightedSubtaskId === row.id;
    if (item.type === "later") {
      return <LaterScheduleRow row={row} selected={selected} marked={active || highlighted}
        onOpen={() => { onOpen(row); onSelect(row); }} onToggle={event => onToggle(row, event)} />;
    }
    return (
      <SubtaskLine row={row} state={lineStateOf(row, "today")} isSelected={selected} isActive={active} isHighlighted={highlighted}
        onOpen={() => onOpen(row)} onSelect={() => onSelect(row)} onToggle={event => onToggle(row, event)}
        onSkip={event => onSkip(row, event)} onPostpone={event => onPostpone(row, event)} />
    );
  };

  return (
    <div
      ref={viewport}
      role="region"
      aria-label="学习任务列表"
      tabIndex={0}
      className="h-[min(62dvh,40rem)] min-h-0 overflow-y-auto focus-visible:outline-2 focus-visible:outline-error lg:h-auto lg:flex-1 [scrollbar-width:thin]"
    >
      <div className="relative" style={{ height: list.getTotalSize() }}>
        {list.getVirtualItems().map(virtualRow => {
          const item = items[virtualRow.index];
          return (
            <div key={virtualRow.key} ref={list.measureElement} data-index={virtualRow.index}
              onFocus={() => setFocusedKey(item.key)}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusedKey(null); }}
              className="absolute inset-x-0 top-0" style={{ transform: `translateY(${virtualRow.start}px)` }}>
              {renderItem(item)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
