import { expect, test } from "bun:test";
import {
  clearPendingWatchaPurchase, markPendingWatchaPurchase,
  PENDING_WATCHA_PURCHASE_MAX_AGE_MS, readPendingWatchaPurchase,
} from "./pending-purchase";

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => { map.delete(key); },
    setItem: (key: string, value: string) => { map.set(key, value); },
  };
}

test("不同账号的购买意图互不可见", () => {
  const storage = fakeStorage();
  const marker = markPendingWatchaPurchase("a", "pack10", storage);
  expect(readPendingWatchaPurchase("a", storage)).toEqual(marker);
  expect(readPendingWatchaPurchase("b", storage)).toBeNull();
});

test("旧响应不能清除后来新建的意图", () => {
  const storage = fakeStorage();
  const first = markPendingWatchaPurchase("a", "pack10", storage);
  const second = markPendingWatchaPurchase("a", "pack30", storage);
  clearPendingWatchaPurchase("a", first.intentId, storage);
  expect(readPendingWatchaPurchase("a", storage)).toEqual(second);
  clearPendingWatchaPurchase("a", second.intentId, storage);
  expect(readPendingWatchaPurchase("a", storage)).toBeNull();
});

test("超龄意图、错误商品和旧全局标记均不可读", () => {
  const legacy = "gradus_pending_watcha_purchase";
  const key = legacy + ":a";
  const storage = fakeStorage({ [legacy]: '{"sku":"pack10"}' });
  const marker = markPendingWatchaPurchase("a", "pack10", storage);
  storage.setItem(key, JSON.stringify({ ...marker,
    startedAt: marker.startedAt - PENDING_WATCHA_PURCHASE_MAX_AGE_MS }));
  expect(readPendingWatchaPurchase("a", storage)).toBeNull();
  storage.setItem(key, JSON.stringify({ ...marker, sku: "invalid" }));
  expect(readPendingWatchaPurchase("a", storage)).toBeNull();
  storage.setItem(key, "{oops");
  expect(readPendingWatchaPurchase("a", storage)).toBeNull();
  expect(storage.getItem(legacy)).toBeNull();
});

test("存储被禁用时仍可发起购买", () => {
  const hostile = {
    getItem() { throw new Error("storage disabled"); },
    setItem() { throw new Error("storage disabled"); },
    removeItem() { throw new Error("storage disabled"); },
  } as unknown as Storage;
  expect(readPendingWatchaPurchase("a", hostile)).toBeNull();
  expect(() => markPendingWatchaPurchase("a", "pack10", hostile)).not.toThrow();
  expect(() => clearPendingWatchaPurchase("a", undefined, hostile)).not.toThrow();
});
