"use client";

import { useMembershipData } from "@/components/membership/use-membership-data";

/** 已确认的规划次数。未校验或未启用商业能力时返回 null。 */
export function useCreditBalance(enabled = true): number | null {
  const { data } = useMembershipData(enabled);
  const commerce = data?.commerce;
  if (!commerce?.enabled || !commerce.balanceVerified) return null;
  return commerce.balance;
}
