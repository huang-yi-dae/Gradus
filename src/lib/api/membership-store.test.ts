import { afterEach, expect, mock, test } from "bun:test";

import {
  getMembershipSnapshot,
  hydrateMembershipSnapshot,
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

test("付款到账时要求补刷：旧请求在飞也会在落地后再取一次新余额", async () => {
  let resolveFirst: ((value: Response) => void) | undefined;
  let calls = 0;
  globalThis.fetch = mock(async () => {
    calls += 1;
    if (calls === 1) return new Promise<Response>((done) => { resolveFirst = done; });
    return Response.json(body("u1", 13));
  }) as unknown as typeof fetch;

  const first = refreshMembership("u1");
  const second = refreshMembership("u1", { rerun: true });
  expect(calls).toBe(1);

  resolveFirst?.(Response.json(body("u1", 3)));
  await Promise.all([first, second]);
  await new Promise((r) => setTimeout(r, 0));

  expect(calls).toBe(2);
  expect(getMembershipSnapshot().data?.commerce?.balance).toBe(13);
});

test("挂载后才灌入本地快照，且只认当前账号", () => {
  const saved = new Map<string, string>();
  saved.set("gradus_membership_snapshot_v1", JSON.stringify({ userId: "u1", data: body("u1", 9) }));
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => { saved.set(key, value); },
      removeItem: (key: string) => { saved.delete(key); },
    },
  };

  try {
    // 模块加载时不读本地：首屏与 SSR 一致，都是空态
    expect(getMembershipSnapshot().data).toBeNull();

    hydrateMembershipSnapshot("u2");
    expect(readMembershipCache("u2")).toBeNull();

    resetMembershipStore();
    // reset 会顺手清掉本地副本，重新放一份再验证按账号灌入
    saved.set("gradus_membership_snapshot_v1", JSON.stringify({ userId: "u1", data: body("u1", 9) }));
    hydrateMembershipSnapshot("u1");
    expect(readMembershipCache("u1")?.commerce?.balance).toBe(9);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test("确认过的快照写进本地，重置时清掉", async () => {
  const saved = new Map<string, string>();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => { saved.set(key, value); },
      removeItem: (key: string) => { saved.delete(key); },
    },
  };

  try {
    globalThis.fetch = mock(async () => Response.json(body("u1", 21))) as unknown as typeof fetch;
    await refreshMembership("u1");

    const persisted = saved.get("gradus_membership_snapshot_v1");
    expect(persisted).toBeTruthy();
    expect(JSON.parse(persisted!).userId).toBe("u1");
    expect(JSON.parse(persisted!).data.commerce.balance).toBe(21);

    resetMembershipStore();
    expect(saved.has("gradus_membership_snapshot_v1")).toBe(false);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});
