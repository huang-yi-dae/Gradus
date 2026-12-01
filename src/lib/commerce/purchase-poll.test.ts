import { expect, test } from "bun:test";
import { nextPurchasePollDelay, PURCHASE_POLL_MAX_ATTEMPTS } from "./purchase-poll";

test("正常核对每五秒重试，达到上限后停止", () => {
  expect(nextPurchasePollDelay(0, 0)).toBe(5000);
  expect(nextPurchasePollDelay(35, 0)).toBe(5000);
  expect(nextPurchasePollDelay(PURCHASE_POLL_MAX_ATTEMPTS, 0)).toBeNull();
});

test("连续错误使用退避，最长三十秒", () => {
  expect(nextPurchasePollDelay(1, 1)).toBe(10000);
  expect(nextPurchasePollDelay(2, 2)).toBe(20000);
  expect(nextPurchasePollDelay(3, 3)).toBe(30000);
});
