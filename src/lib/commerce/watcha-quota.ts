import { createTtlCache } from "@/lib/cache/ttl-cache";
import {
  checkWatchaAccess, WatchaPayError, type WatchaAccess, type WatchaPayConfig,
} from "./watcha-pay";

export type WatchaQuotaSku = "pack10" | "pack30";

function checkedQuota(access: WatchaAccess) {
  if (access.entitlement.type !== "quota") throw new WatchaPayError("商品权益类型不是额度包");
  if (access.access === "unavailable" && access.reason?.code !== "purchasing_suspended") {
    throw new WatchaPayError("额度权益暂时不可用");
  }
  return access.entitlement.remaining ?? 0;
}

export async function getWatchaQuotaBalance(config: WatchaPayConfig, userId: string) {
  const [pack10, pack30] = await Promise.all([
    checkWatchaAccess(config, config.entitlementIds.pack10, userId),
    checkWatchaAccess(config, config.entitlementIds.pack30, userId),
  ]);
  return checkedQuota(pack10) + checkedQuota(pack30);
}

/**
 * 带缓存的余额：会员中心每次打开都要显示余额，但第三方接口一次要几百毫秒。
 * 三十秒内的重复读复用上一次结果，同一用户的并发读合并成一次请求；
 * 付款、兑换成功后调用 `invalidateWatchaQuotaBalance` 立刻作废。
 */
const BALANCE_TTL_MS = 30_000;
const balanceCache = createTtlCache<number>({ ttlMs: BALANCE_TTL_MS, maxEntries: 500 });
const inflightBalances = new Map<string, Promise<number>>();

export async function getWatchaQuotaBalanceCached(config: WatchaPayConfig, userId: string) {
  const cached = balanceCache.read(userId);
  if (cached !== undefined) return cached;

  const pending = inflightBalances.get(userId);
  if (pending) return pending;

  const promise = getWatchaQuotaBalance(config, userId)
    .then((balance) => {
      balanceCache.write(userId, balance);
      return balance;
    })
    .finally(() => {
      inflightBalances.delete(userId);
    });
  inflightBalances.set(userId, promise);
  return promise;
}

export function invalidateWatchaQuotaBalance(userId: string): void {
  balanceCache.drop(userId);
}

/** Select a funded quota; the eventual consume call is still the authority. */
export async function selectWatchaQuota(config: WatchaPayConfig, userId: string) {
  const results = await Promise.allSettled(([
    ["pack10", config.entitlementIds.pack10],
    ["pack30", config.entitlementIds.pack30],
  ] as const).map(async ([sku, entitlementId]) => ({
    sku, entitlementId,
    remaining: checkedQuota(await checkWatchaAccess(config, entitlementId, userId)),
  })));
  const funded = results.find((result) => result.status === "fulfilled" && result.value.remaining > 0);
  if (funded?.status === "fulfilled") return funded.value;
  if (results.some((result) => result.status === "rejected")) throw new WatchaPayError("额度余额无法确认");
  return null;
}
