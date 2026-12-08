import { commerceEnabled, paymentProvider } from "./catalog";
import { getAlipayConfig } from "./alipay";
import { getCreditBalance } from "./credits";
import { getWatchaPayConfig } from "./watcha-pay";
import { getWatchaQuotaBalance, getWatchaQuotaBalanceCached } from "./watcha-quota";

export interface CommerceSummaryOptions {
  /** 付款或兑换刚落地时传 true：绕过第三方余额缓存，当场取一次 */
  fresh?: boolean;
}

export async function getCommerceSummary(
  userId: string,
  canPurchase: boolean,
  options: CommerceSummaryOptions = {},
) {
  if (!commerceEnabled()) return {
    enabled: false, provider: paymentProvider(), paymentReady: false,
    canPurchase: false, balance: 0, balanceVerified: true,
    availableSkus: [] as string[],
  };
  const provider = paymentProvider();
  const config = provider === "watcha" ? getWatchaPayConfig() : null;

  // 本地余额和第三方余额互不依赖：一起发出去，不再串行排队
  const localBalancePromise = getCreditBalance(userId);

  if (provider === "alipay") return {
    enabled: true, provider: "alipay" as const, paymentReady: Boolean(getAlipayConfig()),
    canPurchase, balance: await localBalancePromise, balanceVerified: true,
    availableSkus: ["pack10", "pack30", "pro30"],
  };

  if (!config || !canPurchase) return {
    enabled: true, provider: "watcha" as const, paymentReady: Boolean(config),
    canPurchase, balance: await localBalancePromise, balanceVerified: !canPurchase,
    availableSkus: ["pack10", "pack30"],
  };

  try {
    const remoteBalance = options.fresh
      ? await getWatchaQuotaBalance(config, userId)
      : await getWatchaQuotaBalanceCached(config, userId);
    return {
      enabled: true, provider: "watcha" as const, paymentReady: true,
      canPurchase, balance: (await localBalancePromise) + remoteBalance, balanceVerified: true,
      availableSkus: ["pack10", "pack30"],
    };
  } catch {
    return {
      enabled: true, provider: "watcha" as const, paymentReady: true,
      canPurchase, balance: await localBalancePromise, balanceVerified: false,
      availableSkus: ["pack10", "pack30"],
    };
  }
}
