import { afterEach, expect, mock, test } from "bun:test";

import {
  getMembershipSnapshot,
  readMembershipCache,
  refreshMembership,
  resetMembershipStore,
  subscribeMembership,
} from "./membership-store";

const originalFetch = globalThis.fetch;

const body = (userId: string, balance: number) => ({
  ok: true,
  user: { id: userId, name: userId, email: `${userId}@example.test` },
  membership: {},
  tiers: {},
  commerce: {
    enabled: true, provider: "watcha", paymentReady: true, canPurchase: true,
    balance, balanceVerified: true, availableSkus: ["pack10"],
  },
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  resetMembershipStore();
});

test("刷新后写入快照，并按用户读缓存", async () => {
  globalThis.fetch = mock(async () => Response.json(body("u1", 10))) as unknown as typeof fetch;
  expect(readMembershipCache("u1")).toBeNull();

  const data = await refreshMembership("u1");
  expect(data?.commerce?.balance).toBe(10);
  expect(readMembershipCache("u1")?.commerce?.balance).toBe(10);
  expect(readMembershipCache("u2")).toBeNull();
  expect(getMembershipSnapshot().loading).toBe(false);
});

test("并发刷新只发一次请求，结果通知订阅者", async () => {
  const request = mock(async () => Response.json(body("u1", 7)));
  globalThis.fetch = request as unknown as typeof fetch;
  let notifications = 0;
  const unsubscribe = subscribeMembership(() => { notifications += 1; });

  await Promise.all([refreshMembership("u1"), refreshMembership("u1")]);
  unsubscribe();

  expect(request).toHaveBeenCalledTimes(1);
  expect(notifications).toBeGreaterThanOrEqual(2);
  expect(getMembershipSnapshot().data?.commerce?.balance).toBe(7);
});

test("请求失败时保留上一次确认的数据并标记错误", async () => {
  globalThis.fetch = mock(async () => Response.json(body("u1", 5))) as unknown as typeof fetch;
  await refreshMembership("u1");

  globalThis.fetch = mock(async () => new Response("boom", { status: 500 })) as unknown as typeof fetch;
  const data = await refreshMembership("u1");

  expect(data).toBeNull();
  expect(readMembershipCache("u1")?.commerce?.balance).toBe(5);
  expect(getMembershipSnapshot().error).toBe(true);
  expect(getMembershipSnapshot().loading).toBe(false);
});
