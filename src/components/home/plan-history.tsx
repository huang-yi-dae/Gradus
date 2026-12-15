"use client";

import { useCallback, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/utils/utils";
import { PlanCard } from "./plan-card";

type PlanCardActions = Pick<ComponentProps<typeof PlanCard>, "onOpen" | "onViewPlan" | "onDelete" | "onArchive" | "onRetry">;

interface Props extends PlanCardActions {
  tasks: ComponentProps<typeof PlanCard>["task"][];
  archiveBusy?: Set<string>;
  children: ReactNode;
}

const TWO_COLUMNS = "(min-width: 48rem)";

function subscribeToColumns(onChange: () => void) {
  const query = window.matchMedia(TWO_COLUMNS);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function PlanHistory({ tasks, children, archiveBusy, ...actions }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [focusedRow, setFocusedRow] = useState<{ index: number; key: string } | null>(null);
  const columns = useSyncExternalStore(
    subscribeToColumns,
    () => window.matchMedia(TWO_COLUMNS).matches ? 2 : 1,
    () => 1,
  );
  const rowCount = Math.ceil((tasks.length + 1) / columns);
  const rowKey = useCallback((index: number) => {
    const start = index * columns;
    return JSON.stringify([columns, tasks[start]?.id, columns === 2 ? tasks[start + 1]?.id : null]);
  }, [columns, tasks]);

  // Cards vary in height with their goals, tags and milestones. Measure each
  // grid row as a unit so both columns stay aligned as the user scrolls.
  // eslint-disable-next-line react-hooks/incompatible-library
  const list = useVirtualizer({
    count: rowCount,
    getScrollElement: () => viewport.current,
    getItemKey: rowKey,
    estimateSize: () => 360,
    overscan: 2,
    rangeExtractor: (range) => {
      const visible = defaultRangeExtractor(range);
      // Keep the active control mounted when the viewport scrolls away from it.
      if (!focusedRow || visible.includes(focusedRow.index) || rowKey(focusedRow.index) !== focusedRow.key) {
        return visible;
      }
      return [...visible, focusedRow.index].sort((a, b) => a - b);
    },
  });

  return (
    <div
      ref={viewport}
      role="region"
      aria-label="历史任务"
      tabIndex={0}
      className="h-[min(60dvh,40rem)] overflow-y-auto p-2 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-error"
    >
      <div className="relative" style={{ height: list.getTotalSize() }}>
        {list.getVirtualItems().map((row) => {
          const start = row.index * columns;
          const end = start + columns;
          const key = String(row.key);
          return (
            <div
              key={key}
              data-index={row.index}
              ref={list.measureElement}
              onFocus={() => setFocusedRow({ index: row.index, key })}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocusedRow(null);
              }}
              className={cn("absolute inset-x-0 top-0 grid gap-4 pb-4", columns === 2 ? "grid-cols-2" : "grid-cols-1")}
              style={{ transform: `translateY(${row.start}px)` }}
            >
              {tasks.slice(start, end).map((task) => (
                <PlanCard
                  key={task.id}
                  task={task}
                  {...actions}
                  archiveBusy={archiveBusy?.has(task.id)}
                />
              ))}
              {tasks.length >= start && tasks.length < end && children}
            </div>
          );
        })}
      </div>
    </div>
  );
}
