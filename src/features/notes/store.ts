/**
 * 子任务学习笔记本地存储（按 subtaskId 隔离，供详情弹窗与任务详情页共享）。
 */

const NOTES_KEY = "gradus_subtask_notes_v1";

type NotesMap = Record<string, { text: string; updatedAt: number }>;

let cache: NotesMap = {};
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(NOTES_KEY, JSON.stringify(cache));
    } catch {
      // ignore storage errors
    }
  }
  listeners.forEach((l) => l());
}

export function hydrateNotesStore(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      cache = parsed as NotesMap;
      listeners.forEach((l) => l());
    }
  } catch {
    // ignore malformed storage
  }
}

export function getSubtaskNote(subtaskId: string): string {
  return cache[subtaskId]?.text ?? "";
}

export function getNotesSnapshot(): NotesMap {
  return cache;
}

const EMPTY_NOTES: NotesMap = {};
export function getServerNotesSnapshot(): NotesMap {
  return EMPTY_NOTES;
}

export function subscribeNotes(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function saveSubtaskNote(subtaskId: string, text: string, now = Date.now()): void {
  const trimmed = text.trim();
  const next = { ...cache };
  if (!trimmed) {
    delete next[subtaskId];
  } else {
    next[subtaskId] = { text, updatedAt: now };
  }
  cache = next;
  emit();
}

export function __resetNotesStoreForTests(): void {
  hydrated = false;
  cache = {};
  listeners.forEach((l) => l());
}
