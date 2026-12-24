/**
 * 间隔复习引擎（借鉴 Anki / Readwise 艾宾浩斯复习曲线）：
 * 已完成子任务按 [1, 3, 7, 14] 天自动浮现待复习提醒，标记「已回顾」后推进到下一周期。
 */

import type { SubtaskWithTask } from "@/lib/api/tasks";

export const REVIEW_INTERVALS = [1, 3, 7, 14] as const;
const REVIEW_LOG_KEY = "gradus_review_log_v1";

export interface ReviewLogEntry {
  stage: number; // 已完成的复习阶段数：0 表示尚未复习（待第 1 天），1 表示待第 3 天...
  lastReviewedAt: number;
}

type ReviewLogMap = Record<string, ReviewLogEntry>;

export interface DueReviewItem {
  row: SubtaskWithTask;
  intervalDays: number;
  stage: number;
  overdueDays: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

let logCache: ReviewLogMap = {};
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(REVIEW_LOG_KEY, JSON.stringify(logCache));
    } catch {
      // ignore storage errors
    }
  }
  listeners.forEach((l) => l());
}

export function hydrateReviewLog(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(REVIEW_LOG_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      logCache = parsed as ReviewLogMap;
      listeners.forEach((l) => l());
    }
  } catch {
    // ignore malformed storage
  }
}

export function getReviewLogSnapshot(): ReviewLogMap {
  return logCache;
}

const EMPTY_LOG: ReviewLogMap = {};
export function getServerReviewLogSnapshot(): ReviewLogMap {
  return EMPTY_LOG;
}

export function subscribeReviewLog(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function markSubtaskReviewed(subtaskId: string, now = Date.now()): void {
  const cur = logCache[subtaskId];
  const nextStage = (cur?.stage ?? 0) + 1;
  logCache = {
    ...logCache,
    [subtaskId]: { stage: nextStage, lastReviewedAt: now },
  };
  emit();
}

/** 计算当前到期需要复习的已完成子任务列表（按超期天数降序，最多返回 limit 条） */
export function computeDueReviews(
  rows: SubtaskWithTask[],
  log: ReviewLogMap,
  now = Date.now(),
  limit = 5,
): DueReviewItem[] {
  const due: DueReviewItem[] = [];
  for (const row of rows) {
    if (!row.completed || !row.completedAt) continue;
    const entry = log[row.id];
    const stage = entry?.stage ?? 0;
    if (stage >= REVIEW_INTERVALS.length) continue;

    const intervalDays = REVIEW_INTERVALS[stage];
    const anchorMs = entry?.lastReviewedAt ?? new Date(row.completedAt).getTime();
    if (!Number.isFinite(anchorMs)) continue;

    const elapsedDays = Math.floor((now - anchorMs) / MS_PER_DAY);
    if (elapsedDays >= intervalDays) {
      due.push({
        row,
        intervalDays,
        stage,
        overdueDays: elapsedDays - intervalDays,
      });
    }
  }

  due.sort((a, b) => b.overdueDays - a.overdueDays || a.intervalDays - b.intervalDays);
  return due.slice(0, limit);
}

export function __resetReviewLogForTests(): void {
  hydrated = false;
  logCache = {};
  listeners.forEach((l) => l());
}
