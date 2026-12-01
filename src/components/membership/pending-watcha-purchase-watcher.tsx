"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { fetchWatchaAccess } from "@/lib/api/commerce";
import { auth, useSessionUser } from "@/lib/auth-shim";
import { clearPendingWatchaPurchase, readPendingWatchaPurchase } from "@/lib/commerce/pending-purchase";
import { deriveWatchaReturnState } from "@/lib/commerce/watcha-return-state";

const MIN_CHECK_INTERVAL_MS = 4000;
const MOUNT_CHECK_DELAY_MS = 1200;

export function PendingWatchaPurchaseWatcher() {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const pathname = usePathname();

  useEffect(() => {
    if (!userId || pathname === "/payment/return") return;
    let active = true;
    let inFlight = false;
    let lastCheckAt = 0;

    async function check() {
      if (!active || !userId || auth.user?.id !== userId || inFlight
        || Date.now() - lastCheckAt < MIN_CHECK_INTERVAL_MS) return;
      const pending = readPendingWatchaPurchase(userId);
      if (!pending) return;
      inFlight = true;
      lastCheckAt = Date.now();
      try {
        const result = await fetchWatchaAccess(pending.sku);
        if (!active || auth.user?.id !== userId
          || readPendingWatchaPurchase(userId)?.intentId !== pending.intentId) return;
        if (deriveWatchaReturnState(result, "", pending) === "available") {
          clearPendingWatchaPurchase(userId, pending.intentId);
          toast.success(`检测到可用权益 · 当前 ${result.remaining ?? 0} 次`);
        }
      } catch {
        // 保留购买意图，回到前台后仍可查询。
      } finally {
        inFlight = false;
      }
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const timer = setTimeout(onVisible, MOUNT_CHECK_DELAY_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [pathname, userId]);

  return null;
}
