"use client";

import { useEffect, useState } from "react";
import { fetchUserMembership } from "@/lib/api/membership";
import { auth, useSessionUser } from "@/lib/auth-shim";

/** 已确认的规划次数。未校验或未启用商业能力时返回 null。 */
export function useCreditBalance(enabled = true): number | null {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const [result, setResult] = useState<{ userId: string; balance: number | null } | null>(null);

  useEffect(() => {
    if (!enabled || !userId) return;
    let active = true;
    void fetchUserMembership().then((data) => {
      if (!active || auth.user?.id !== userId || (data && data.user?.id !== userId)) return;
      const commerce = data?.commerce;
      setResult({ userId, balance: commerce?.enabled && commerce.balanceVerified ? commerce.balance : null });
    });
    return () => { active = false; };
  }, [enabled, userId]);

  return result && result.userId === userId ? result.balance : null;
}
