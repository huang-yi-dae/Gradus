import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { updateCurrentUser } from "@/lib/auth/user-provider";
import { markPendingWatchaPurchase, readPendingWatchaPurchase } from "@/lib/commerce/pending-purchase";
import { PendingWatchaPurchaseWatcher } from "./pending-watcha-purchase-watcher";
import { WatchaPurchaseTab } from "./watcha-purchase-tab";

const pendingResponse = () => Response.json({ ok: true, sku: "pack10", access: "purchase_required", remaining: 0 });
const availableResponse = () => Response.json({ ok: true, sku: "pack10", access: "granted", remaining: 10 });
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
const originalFetch = globalThis.fetch;
const timers = new Map<ReturnType<typeof setTimeout>, { delay: number; run: () => void }>();
const account = (id: string) => ({ id, name: id, email: `${id}@example.test` });

let browser: Window;
let root: Root;
let success: ReturnType<typeof spyOn<typeof toast, "success">>;

beforeEach(() => {
  browser = new Window({ url: "https://example.test/app" });
  for (const key of ["window", "document", "localStorage", "navigator", "HTMLElement"] as const) {
    Object.defineProperty(globalThis, key, { configurable: true, value: browser[key] });
  }
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  browser.document.body.appendChild(browser.document.createElement("div"));
  root = createRoot(browser.document.body.firstElementChild as unknown as Element);
  updateCurrentUser(account("a"));
  success = spyOn(toast, "success").mockReturnValue("");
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

test("前台可见时自动查到延迟权益，且提示仅确认权益", async () => {
  const request = mock().mockResolvedValueOnce(pendingResponse()).mockResolvedValueOnce(availableResponse());
  globalThis.fetch = request as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  await tick(5000);
  expect(request).toHaveBeenCalledTimes(2);
  expect(success).toHaveBeenCalledWith("检测到可用权益 · 当前 10 次");
  expect(readPendingWatchaPurchase("a")).toBeNull();
});

test("第二次查询失败后退避并继续", async () => {
  const request = mock().mockResolvedValueOnce(pendingResponse())
    .mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(availableResponse());
  globalThis.fetch = request as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  await tick(5000);
  await tick(10000);
  expect(request).toHaveBeenCalledTimes(3);
  expect(success).toHaveBeenCalledTimes(1);
});

test("检查 36 次后停止，保留意图", async () => {
  const request = mock(async () => pendingResponse());
  globalThis.fetch = request as unknown as typeof fetch;
  await mountWatcher();
  await tick(1200);
  for (let i = 1; i < 36; i++) await tick(5000);
  expect(request).toHaveBeenCalledTimes(36);
  expect(timers.size).toBe(0);
  expect(readPendingWatchaPurchase("a")).not.toBeNull();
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
