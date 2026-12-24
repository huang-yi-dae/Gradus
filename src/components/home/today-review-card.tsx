"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Check, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Mono } from "@/components/ui/eyebrow";
import {
  computeDueReviews,
  getReviewLogSnapshot,
  getServerReviewLogSnapshot,
  hydrateReviewLog,
  markSubtaskReviewed,
  subscribeReviewLog,
} from "@/features/review/spaced-review";
import type { SubtaskWithTask } from "@/lib/api/tasks";

interface TodayReviewCardProps {
  allRows: SubtaskWithTask[];
  onOpen: (row: SubtaskWithTask) => void;
}

/**
 * 今日间隔复习提醒卡（无到期项时不占任何空间）：
 * 挂载后再按客户端当前时间计算到期项，避免 SSR 与客户端水合不一致。
 */
export function TodayReviewCard({ allRows, onOpen }: TodayReviewCardProps) {
  const reviewLog = useSyncExternalStore(
    subscribeReviewLog,
    getReviewLogSnapshot,
    getServerReviewLogSnapshot,
  );
  const [clientNow, setClientNow] = useState<number | null>(null);

  useEffect(() => {
    hydrateReviewLog();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端挂载后取当前时间戳，避免 SSR 水合不一致
    setClientNow(Date.now());
  }, []);

  const dueItems = useMemo(
    () => (clientNow === null ? [] : computeDueReviews(allRows, reviewLog, clientNow, 3)),
    [allRows, reviewLog, clientNow],
  );

  if (dueItems.length === 0) return null;

  return (
    <div className="mt-3 rounded-field border border-bd-card bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-body-sm font-bold text-ink">
          <RotateCcw size={14} strokeWidth={2} className="text-error" aria-hidden="true" />
          今日间隔复习 · {dueItems.length} 项
        </span>
        <Mono className="text-2xs text-text-3">1 / 3 / 7 / 14 天记忆巩固</Mono>
      </div>

      <ul className="mt-2.5 flex flex-col gap-1.5">
        {dueItems.map((item) => (
          <li
            key={item.row.id}
            className="flex items-center justify-between gap-2 rounded-tag bg-cream-light px-3 py-2"
          >
            <button
              type="button"
              onClick={() => onOpen(item.row)}
              className="min-w-0 flex-1 text-left transition-colors hover:text-error"
            >
              <span className="block truncate text-body-sm font-bold text-ink">{item.row.title}</span>
              <span className="block text-caption text-text-3">
                {item.row.taskTitle} · 第 {item.intervalDays} 天复习
              </span>
            </button>
            <Button
              variant="outline"
              size="xs"
              className="shrink-0 rounded-field"
              onClick={() => {
                markSubtaskReviewed(item.row.id);
                toast.success(`已巩固「${item.row.title}」，进入下一复习周期`);
              }}
            >
              <Check size={12} strokeWidth={2} aria-hidden="true" />
              已回顾
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
