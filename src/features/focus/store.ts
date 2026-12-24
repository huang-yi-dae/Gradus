/**
 * 任务内嵌专注计时器（番茄钟）模块级状态：
 * 跨 /app 视图与 /task/[id] 详情页共享同一场专注会话，并持久化到 localStorage。
 */

const STORAGE_KEY = "gradus_focus_session_v1";

export interface FocusTarget {
  taskId: string;
  subtaskId: string;
  title: string;
  bloomLevel?: number | null;
}

export interface FocusSnapshot {
  target: FocusTarget | null;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  startedAt: number | null;
  completedTodaySec: number;
  todayKey: string;
}

function localDayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const SERVER_SNAPSHOT: FocusSnapshot = {
  target: null,
  durationSec: 25 * 60,
  remainingSec: 25 * 60,
  running: false,
  startedAt: null,
  completedTodaySec: 0,
  todayKey: "",
};

let snapshot: FocusSnapshot = { ...SERVER_SNAPSHOT, todayKey: localDayKey() };
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }
  listeners.forEach((l) => l());
}

function normalizeDay(state: FocusSnapshot, now = Date.now()): FocusSnapshot {
  const key = localDayKey(now);
  if (state.todayKey === key) return state;
  return { ...state, todayKey: key, completedTodaySec: 0 };
}

export function hydrateFocusStore(now = Date.now()): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<FocusSnapshot>;
    if (!parsed || typeof parsed !== "object") return;
    const durationSec = typeof parsed.durationSec === "number" && parsed.durationSec >= 60 ? parsed.durationSec : 25 * 60;
    const base: FocusSnapshot = normalizeDay(
      {
        target: parsed.target ?? null,
        durationSec,
        remainingSec: typeof parsed.remainingSec === "number" ? Math.max(0, parsed.remainingSec) : durationSec,
        running: Boolean(parsed.running && parsed.target),
        startedAt: typeof parsed.startedAt === "number" ? parsed.startedAt : null,
        completedTodaySec: typeof parsed.completedTodaySec === "number" ? Math.max(0, parsed.completedTodaySec) : 0,
        todayKey: typeof parsed.todayKey === "string" ? parsed.todayKey : localDayKey(now),
      },
      now,
    );
    snapshot = base;
    listeners.forEach((l) => l());
  } catch {
    // ignore malformed localStorage
  }
}

export function getFocusSnapshot(): FocusSnapshot {
  return snapshot;
}

export function getServerFocusSnapshot(): FocusSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribeFocus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function commitElapsed(state: FocusSnapshot, now: number): FocusSnapshot {
  if (!state.running || state.startedAt === null) return state;
  const elapsed = Math.max(0, Math.floor((now - state.startedAt) / 1000));
  if (elapsed === 0) return state;
  const applied = Math.min(elapsed, state.remainingSec);
  const nextRemaining = Math.max(0, state.remainingSec - applied);
  return {
    ...state,
    remainingSec: nextRemaining,
    completedTodaySec: state.completedTodaySec + applied,
    startedAt: nextRemaining > 0 ? state.startedAt + applied * 1000 : null,
    running: nextRemaining > 0,
  };
}

export function startFocus(target: FocusTarget, minutes?: number, now = Date.now()): void {
  const cur = commitElapsed(normalizeDay(snapshot, now), now);
  const durationSec = minutes ? Math.max(1, Math.round(minutes)) * 60 : cur.durationSec;
  const sameTarget = cur.target?.subtaskId === target.subtaskId;
  const remainingSec = sameTarget && cur.remainingSec > 0 && !minutes ? cur.remainingSec : durationSec;
  snapshot = {
    ...cur,
    target,
    durationSec,
    remainingSec,
    running: true,
    startedAt: now,
  };
  emit();
}

export function toggleFocusRunning(now = Date.now()): void {
  const cur = normalizeDay(snapshot, now);
  if (!cur.target) return;
  if (cur.running) {
    const settled = commitElapsed(cur, now);
    snapshot = { ...settled, running: false, startedAt: null };
  } else {
    const remainingSec = cur.remainingSec > 0 ? cur.remainingSec : cur.durationSec;
    snapshot = { ...cur, remainingSec, running: true, startedAt: now };
  }
  emit();
}

export function setFocusPreset(minutes: number, now = Date.now()): void {
  const cur = commitElapsed(normalizeDay(snapshot, now), now);
  const durationSec = Math.max(1, Math.round(minutes)) * 60;
  snapshot = {
    ...cur,
    durationSec,
    remainingSec: durationSec,
    running: false,
    startedAt: null,
  };
  emit();
}

export function resetFocus(now = Date.now()): void {
  const cur = commitElapsed(normalizeDay(snapshot, now), now);
  snapshot = {
    ...cur,
    remainingSec: cur.durationSec,
    running: false,
    startedAt: null,
  };
  emit();
}

/** 处于心流状态或倒计时结束时，快速延长指定分钟数并保持/恢复计时 */
export function extendFocus(minutes = 5, now = Date.now()): void {
  const cur = commitElapsed(normalizeDay(snapshot, now), now);
  if (!cur.target) return;
  const deltaSec = Math.max(1, Math.round(minutes)) * 60;
  snapshot = {
    ...cur,
    durationSec: cur.durationSec + deltaSec,
    remainingSec: cur.remainingSec + deltaSec,
    running: true,
    startedAt: now,
  };
  emit();
}

export function tickFocus(now = Date.now()): { finished: boolean } {
  const cur = normalizeDay(snapshot, now);
  if (!cur.running || cur.startedAt === null) return { finished: false };
  const wasPositive = cur.remainingSec > 0;
  const next = commitElapsed(cur, now);
  if (next.remainingSec === cur.remainingSec && next.running === cur.running) {
    return { finished: false };
  }
  snapshot = next;
  emit();
  return { finished: wasPositive && next.remainingSec === 0 };
}

export function stopFocus(now = Date.now()): void {
  const settled = commitElapsed(normalizeDay(snapshot, now), now);
  snapshot = {
    ...settled,
    target: null,
    running: false,
    startedAt: null,
    remainingSec: settled.durationSec,
  };
  emit();
}

export function __resetFocusStoreForTests(now = Date.now()): void {
  hydrated = false;
  snapshot = { ...SERVER_SNAPSHOT, todayKey: localDayKey(now) };
  listeners.forEach((l) => l());
}
