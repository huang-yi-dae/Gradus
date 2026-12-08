import { expect, test } from "bun:test";
import { nextPurchasePollDelay, PURCHASE_POLL_FAST_ATTEMPTS, PURCHASE_POLL_NOTICE_ATTEMPTS } from "./purchase-poll";

test("前 2 分钟每 5s 快速核对，之后退到 30s，不再放弃", () => {
  expect(nextPurchasePollDelay(0, 0)).toBe(5000);
  expect(nextPurchasePollDelay(PURCHASE_POLL_FAST_ATTEMPTS - 1, 0)).toBe(5000);
  expect(nextPurchasePollDelay(PURCHASE_POLL_FAST_ATTEMPTS, 0)).toBe(30_000);
  expect(nextPurchasePollDelay(PURCHASE_POLL_NOTICE_ATTEMPTS, 0)).toBe(30_000);
  expect(nextPurchasePollDelay(3600, 0)).toBe(30_000);
});

test("连续错误使用退避，最长三十秒", () => {
  expect(nextPurchasePollDelay(1, 1)).toBe(10000);
  expect(nextPurchasePollDelay(2, 2)).toBe(20000);
  expect(nextPurchasePollDelay(3, 3)).toBe(30000);
  expect(nextPurchasePollDelay(PURCHASE_POLL_FAST_ATTEMPTS, 2)).toBe(30000);
});
