export const PURCHASE_POLL_INTERVAL_MS = 5000;
export const PURCHASE_POLL_MAX_ATTEMPTS = 36;

export function nextPurchasePollDelay(attempt: number, consecutiveErrors: number): number | null {
  if (attempt >= PURCHASE_POLL_MAX_ATTEMPTS) return null;
  return Math.min(PURCHASE_POLL_INTERVAL_MS * 2 ** consecutiveErrors, 30_000);
}
