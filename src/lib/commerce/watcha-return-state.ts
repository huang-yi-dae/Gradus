import type { WatchaAccessView } from "@/lib/api/commerce";
import type { PendingWatchaPurchase } from "./pending-purchase";

export type WatchaReturnState = "available" | "pending" | "error" | "unverified";

/** access 只证明当前权益状态。 */
export function deriveWatchaReturnState(
  access: WatchaAccessView | null,
  error: string,
  pending: PendingWatchaPurchase | null,
): WatchaReturnState {
  if (error) return "error";
  if (!pending || (access && access.sku !== pending.sku)) return "unverified";
  if (access && (access.access === "granted" || (access.remaining ?? 0) > 0)) return "available";
  return "pending";
}
