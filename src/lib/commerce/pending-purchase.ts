import { getProduct, type ProductSku } from "./catalog";

const STORAGE_KEY = "gradus_pending_watcha_purchase";
export const PENDING_WATCHA_PURCHASE_EVENT = "gradus:watcha-purchase";
export const PENDING_WATCHA_PURCHASE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface PendingWatchaPurchase {
  intentId: string;
  userId: string;
  sku: ProductSku;
  startedAt: number;
  notified: boolean;
}

function storageOrNull(explicit?: Storage | null): Storage | null {
  if (explicit !== undefined) return explicit;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function readPendingWatchaPurchase(userId: string, storage?: Storage | null): PendingWatchaPurchase | null {
  const store = storageOrNull(storage);
  if (!store) return null;
  try {
    store.removeItem(STORAGE_KEY);
    const raw = store.getItem(`${STORAGE_KEY}:${userId}`);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingWatchaPurchase> | null;
    if (!value || value.userId !== userId || !value.intentId || typeof value.intentId !== "string"
      || typeof value.sku !== "string" || !getProduct(value.sku)
      || typeof value.startedAt !== "number" || !Number.isFinite(value.startedAt)) return null;
    const age = Date.now() - value.startedAt;
    if (age < 0 || age >= PENDING_WATCHA_PURCHASE_MAX_AGE_MS) return null;
    return { ...value, userId, intentId: value.intentId, sku: value.sku,
      startedAt: value.startedAt, notified: value.notified === true };
  } catch {
    return null;
  }
}

export function clearPendingWatchaPurchase(userId: string, intentId?: string, storage?: Storage | null): void {
  const store = storageOrNull(storage);
  if (!store) return;
  try {
    if (intentId && readPendingWatchaPurchase(userId, store)?.intentId !== intentId) return;
    store.removeItem(`${STORAGE_KEY}:${userId}`);
  } catch { /* 隐私模式下存储可能不可写 */ }
}

export function markPendingWatchaPurchase(userId: string, sku: ProductSku, storage?: Storage | null): PendingWatchaPurchase {
  const value = { userId, sku, intentId: crypto.randomUUID(), startedAt: Date.now(), notified: false };
  try {
    const store = storageOrNull(storage);
    store?.removeItem(STORAGE_KEY);
    store?.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(value));
  } catch { /* 存储失败不阻断购买 */ }
  if (typeof window !== "undefined") window.dispatchEvent(new window.Event(PENDING_WATCHA_PURCHASE_EVENT));
  return value;
}
