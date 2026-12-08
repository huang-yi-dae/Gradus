import { describe, expect, test } from "bun:test";

import { createTtlCache } from "./ttl-cache";

describe("createTtlCache", () => {
  test("未过期命中，过期后失效", () => {
    let clock = 1_000;
    const cache = createTtlCache<string>({ ttlMs: 500, now: () => clock });
    cache.write("u1", "a");
    expect(cache.read("u1")).toBe("a");
    clock += 499;
    expect(cache.read("u1")).toBe("a");
    clock += 1;
    expect(cache.read("u1")).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  test("drop 与 clear 立刻失效", () => {
    const cache = createTtlCache<number>({ ttlMs: 10_000 });
    cache.write("u1", 1);
    cache.write("u2", 2);
    cache.drop("u1");
    expect(cache.read("u1")).toBeUndefined();
    expect(cache.read("u2")).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });

  test("超过上限时先丢最早写入的键", () => {
    const cache = createTtlCache<number>({ ttlMs: 10_000, maxEntries: 2 });
    cache.write("a", 1);
    cache.write("b", 2);
    cache.write("c", 3);
    expect(cache.read("a")).toBeUndefined();
    expect(cache.read("b")).toBe(2);
    expect(cache.read("c")).toBe(3);
  });

  test("重复写已有键不会触发淘汰", () => {
    const cache = createTtlCache<number>({ ttlMs: 10_000, maxEntries: 1 });
    cache.write("a", 1);
    cache.write("a", 2);
    expect(cache.read("a")).toBe(2);
    expect(cache.size).toBe(1);
  });
});
