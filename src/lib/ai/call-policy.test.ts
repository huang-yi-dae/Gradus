import { expect, test } from "bun:test";
import { aiRetryDelayMs, shouldRetryAiCall, withAiRetry } from "./call-policy";

test("只重试暂态错误", () => {
  expect(shouldRetryAiCall(new Error("timeout"))).toBe(true);
  expect(shouldRetryAiCall(new TypeError("fetch failed"))).toBe(true);
  expect(shouldRetryAiCall({ status: 429 })).toBe(true);
  expect(shouldRetryAiCall({ status: 504 })).toBe(true);
  expect(shouldRetryAiCall({ status: 401, message: "timeout" })).toBe(false);
  expect(shouldRetryAiCall(new Error("invalid api key"))).toBe(false);
  expect(shouldRetryAiCall(new DOMException("cancelled", "AbortError"))).toBe(false);
  expect(aiRetryDelayMs(0)).toBe(1000);
  expect(aiRetryDelayMs(2)).toBe(4000);
});

test("总时限取消正在读取的调用", async () => {
  const controller = new AbortController();
  let attemptSignal: AbortSignal | undefined;
  const result = withAiRetry((signal) => {
    attemptSignal = signal;
    return new Promise(() => {});
  }, controller.signal);
  controller.abort(new DOMException("Analysis deadline exceeded", "TimeoutError"));
  await expect(result).rejects.toHaveProperty("name", "TimeoutError");
  expect(attemptSignal?.aborted).toBe(true);
});
