import { expect, test } from "bun:test";
import { deriveWatchaReturnState } from "./watcha-return-state";
import type { WatchaAccessView } from "@/lib/api/commerce";

const intent = { intentId: "i", userId: "a", sku: "pack10", startedAt: 1, notified: false } as const;
const view: WatchaAccessView = {
  ok: true, sku: "pack10", access: "granted",
  remaining: 10, startsAt: null, expiresAt: null,
  reason: null, purchaseUrl: null, purchaseQrUrl: null,
};

test("已有权益在缺少本次意图时只能标为未验证", () => {
  expect(deriveWatchaReturnState(view, "", null)).toBe("unverified");
  expect(deriveWatchaReturnState(view, "", { ...intent, sku: "pack30" })).toBe("unverified");
});

test("同商品意图与正余额只确认权益可用", () => {
  expect(deriveWatchaReturnState(view, "", intent)).toBe("available");
  expect(deriveWatchaReturnState({ ...view, access: "purchase_required" }, "", intent)).toBe("available");
});

test("尚无数据或额度仍不可用时处于待确认", () => {
  expect(deriveWatchaReturnState(null, "", intent)).toBe("pending");
  expect(deriveWatchaReturnState({ ...view, access: "purchase_required", remaining: 0 }, "", intent)).toBe("pending");
});

test("查询失败使用单独状态", () => {
  expect(deriveWatchaReturnState(null, "暂时无法查询权益", intent)).toBe("error");
});
