/**
 * 付款到账核对的节奏。
 *
 * 扫码付款（尤其桌面端二维码）常常要好几分钟：以前 36 次 × 5s 只等 3 分钟就放弃，
 * 还会把待核对意图清掉，导致用户付完钱看到的还是旧次数，非要退出会员中心再进来才刷新。
 * 现在前 2 分钟每 5s 快速核对，之后退到 30s 一直等，直到意图本身 24 小时过期。
 */
export const PURCHASE_POLL_INTERVAL_MS = 5000;
export const PURCHASE_POLL_FAST_ATTEMPTS = 24;
export const PURCHASE_POLL_SLOW_INTERVAL_MS = 30_000;
/** 迟迟没到账时提示一次的检查次数（约 5 分钟）；提示之后继续核对。 */
export const PURCHASE_POLL_NOTICE_ATTEMPTS = 34;

export function nextPurchasePollDelay(attempt: number, consecutiveErrors: number): number {
  const base = attempt >= PURCHASE_POLL_FAST_ATTEMPTS
    ? PURCHASE_POLL_SLOW_INTERVAL_MS
    : PURCHASE_POLL_INTERVAL_MS;
  return Math.min(base * 2 ** consecutiveErrors, 30_000);
}
