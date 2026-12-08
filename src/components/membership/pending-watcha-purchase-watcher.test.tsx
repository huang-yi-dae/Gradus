import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { resetMembershipStore } from "@/lib/api/membership-store";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { markPendingWatchaPurchase, readPendingWatchaPurchase } from "@/lib/commerce/pending-purchase";
import { PendingWatchaPurchaseWatcher } from "./pending-watcha-purchase-watcher";
import { WatchaPurchaseTab } from "./watcha-purchase-tab";

const pendingResponse = () => Response.json({ ok: true, sku: "pack10", access: "purchase_required", remaining: 0 });
const availableResponse = () => Response.json({ ok: true, sku: "pack10", access: "granted", remaining: 10 });
const membershipResponse = () => Response.json({
  ok: true,
  user: { id: "a", name: "a", email: "a@example.test" },
  membership: {},
  tiers: {},
  commerce: {
    enabled: true, provider: "watcha", paymentReady: true, canPurchase: true,
    balance: 10, balanceVerified: true, availableSkus: ["pack10"],
  },
});
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
const originalFetch = globalThis.fetch;
const timers = new Map<ReturnType<typeof setTimeout>, { delay: number; run: () => void }>();
const account = (id: string) => ({ id, name: id, email: `${id}@example.test` });

/** 按 URL 分流：权益接口吃 access 队列，会员快照接口单独回应，避免互相打乱计数 */
function routedFetch(access: Array<() => Response | Promise<Response>>) {
  const calls = { access: 0, membership: 0 };
  const fn = mock(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/payments/watcha/access")) {
      const next = access[Math.min(calls.access, access.length - 1)];
      calls.access += 1;
      return next();
    }
    calls.membership += 1;
    return membershipResponse();
  });
  return { fn, calls };
}

let browser: Window;
let root: Root;
let success: ReturnType<typeof spyOn<typeof toast, "success">>;
let failure: ReturnType<typeof spyOn<typeof toast, "error">>;

beforeEach(() => {
  resetMembershipStore();
  browser = new Window({ url: "https://example.test/app" });
  for (const key of ["window", "document", "localStorage", "navigator", "HTMLElement"] as const) {
    Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  }
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  browser.document.body.appendChild(browser.document.createElement("div"));
  root = createRoot(browser.document.body.firstElementChild as unknown as Element);
  updateCurrentUser(account("a"));
  success = spyOn(toast, "success").mockReturnValue("");
  failure = spyOn(toast, "error").mockReturnValue("");
  spyOn(globalThis, "setTimeout").mockImplementation((run, delay, ...args) => {
    const handle = realSetTimeout(run, delay, ...args);
    if (delay && delay >= 1200 && delay <= 30_000) {
      realClearTimeout(handle);
      timers.set(handle, { delay, run: () => run(...args) });
    }
    return handle;
  });
  spyOn(globalThis, "clearTimeout").mockImplementation((handle) => {
    if (handle) timers.delete(handle as ReturnType<typeof setTimeout>);
    realClearTimeout(handle);
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  mock.restore();
  globalThis.fetch = originalFetch;
  timers.clear();
  updateCurrentUser(null);
  resetMembershipStore();
  await browser.close();
  for (const key of ["window", "document", "localStorage", "navigator", "HTMLElement", "IS_REACT_ACT_ENVIRONMENT"]) {
    Reflect.deleteProperty(globalThis, key);
  }
});

async function mountWatcher() {
  markPendingWatchaPurchase("a", "pack10");
  await act(async () => { root.render(<PendingWatchaPurchaseWatcher />); });
}

async function tick(delay: number) {
  const timer = [...timers.entries()].find(([, task]) => task.delay === delay);
  expect(timer).toBeDefined();
  if (!timer) return;
  timers.delete(timer[0]);
  await act(async () => { timer[1].run(); });
}

test("前台可见时自动查到延迟权益，提示购买成功并刷新会员快照", async () => {
  const { fn, calls } = routedFetch([pendingResponse, availableResponse]);
  globalThis.fetch = fn as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  await tick(5000);
  expect(calls.access).toBe(2);
  expect(success).toHaveBeenCalledWith("购买成功 · 当前可用 10 次规划");
  expect(calls.membership).toBeGreaterThanOrEqual(1);
  expect(readPendingWatchaPurchase("a")).toBeNull();
});

test("第二次查询失败后退避并继续", async () => {
  const { fn, calls } = routedFetch([
    pendingResponse,
    () => Promise.reject(new Error("offline")),
    availableResponse,
  ]);
  globalThis.fetch = fn as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  await tick(5000);
  await tick(10000);
  expect(calls.access).toBe(3);
  expect(success).toHaveBeenCalledTimes(1);
});

test("检查 36 次仍没到账时给出明确结果并停止轮询", async () => {
  const { fn, calls } = routedFetch([pendingResponse]);
  globalThis.fetch = fn as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  for (let i = 1; i < 36; i++) await tick(5000);
  expect(calls.access).toBe(36);
  expect(timers.size).toBe(0);
  expect(failure).toHaveBeenCalledTimes(1);
  expect(String(failure.mock.calls[0]?.[0])).toContain("还没核对到这笔付款");
  expect(readPendingWatchaPurchase("a")).toBeNull();
});

test("账号切换后迟到的响应不会触发提示或清除意图", async () => {
  let resolve: ((response: Response) => void) | undefined;
  globalThis.fetch = mock(() => new Promise<Response>((done) => { resolve = done; })) as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  await act(async () => {
    updateCurrentUser(account("b"));
    markPendingWatchaPurchase("b", "pack10");
    resolve?.(availableResponse());
  });
  expect(success).not.toHaveBeenCalled();
  expect(readPendingWatchaPurchase("a")).not.toBeNull();
  expect(readPendingWatchaPurchase("b")).not.toBeNull();
});

test("唤起支付宝没有离开页面时允许再次购买", async () => {
  Object.defineProperty(browser.navigator, "userAgent", { configurable: true, value: "Android" });
  const assign = spyOn(browser.location, "assign").mockImplementation(() => {});
  const request = mock(async () => Response.json({ ok: true, purchaseUrl: "alipays://purchase" }));
  globalThis.fetch = request as unknown as typeof fetch;
  await act(async () => {
    root.render(<WatchaPurchaseTab balance={3} balanceVerified paymentReady canPurchase availableSkus={["pack10"]} />);
  });
  const button = browser.document.querySelector("button");
  expect(button).not.toBeNull();
  await act(async () => { button?.click(); });
  expect(assign).toHaveBeenCalledWith("alipays://purchase");
  expect(button?.disabled).toBe(false);
});
