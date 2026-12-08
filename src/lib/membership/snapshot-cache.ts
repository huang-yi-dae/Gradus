import { createTtlCache } from "@/lib/cache/ttl-cache";

/**
 * 会员快照的进程内缓存。
 *
 * 打开会员中心会同时打四条库查询和一次第三方余额校验，冷启动时能到两三秒。
 * 同一份数据十秒内的重复请求直接复用，兑换码、付款成功后由对应写入方调用
 * `invalidateMembershipSnapshot` 主动失效，用户看到的仍是「刚发生的事」。
 */

const TTL_MS = 10_000;

const cache = createTtlCache<unknown>({ ttlMs: TTL_MS, maxEntries: 200 });

export function readMembershipSnapshot<T>(userId: string): T | undefined {
  return cache.read(userId) as T | undefined;
}

export function writeMembershipSnapshot(userId: string, payload: unknown): void {
  cache.write(userId, payload);
}

export function invalidateMembershipSnapshot(userId: string): void {
  cache.drop(userId);
}
