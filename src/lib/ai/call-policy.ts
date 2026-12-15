import { setTimeout as wait } from "node:timers/promises";

export const AI_ATTEMPT_TIMEOUT_MS = 120_000;
export const ANALYZE_DEADLINE_MS = 300_000;
const MAX_RETRIES = 2;

export function shouldRetryAiCall(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message, status } = error as { name?: string; message?: string; status?: number };
  if (name === "AbortError") return false;
  if (typeof status === "number") return status === 429 || (status >= 500 && status <= 599);
  return name === "TimeoutError" || /\b(timeout|timed out|fetch failed|network error|ETIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN)\b/i.test(message ?? "");
}

export function aiRetryDelayMs(attempt: number): number {
  return 1000 * 2 ** attempt;
}

export function aiTimeout(parent: AbortSignal, ms: number) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(new DOMException("AI response timeout", "TimeoutError")), ms);
  return { signal: AbortSignal.any([parent, timeout.signal]), clear: () => clearTimeout(timer) };
}

/** 即使上游忽略信号，也在请求时限内结束等待。 */
export async function withinAiDeadline<T>(signal: AbortSignal, call: () => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  let onAbort: () => void = () => {};
  const stopped = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([call(), stopped]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

export async function withAiRetry<T>(call: (signal: AbortSignal) => Promise<T>, deadline: AbortSignal): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    const timeout = aiTimeout(deadline, AI_ATTEMPT_TIMEOUT_MS);
    let backoff = 0;
    try {
      return await withinAiDeadline(timeout.signal, () => call(timeout.signal));
    } catch (error) {
      deadline.throwIfAborted();
      if (attempt >= MAX_RETRIES || !shouldRetryAiCall(error)) throw error;
      const retryAfterMs = (error as { retryAfterMs?: number }).retryAfterMs;
      backoff = Math.max(aiRetryDelayMs(attempt), retryAfterMs ?? 0);
    } finally {
      timeout.clear();
    }
    try {
      await wait(backoff, undefined, { signal: deadline });
    } catch (error) {
      deadline.throwIfAborted();
      throw error;
    }
  }
}
