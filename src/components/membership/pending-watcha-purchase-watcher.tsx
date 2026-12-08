"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { fetchWatchaAccess } from "@/lib/api/commerce";
import { refreshMembership } from "@/lib/api/membership-store";
import { auth, useSessionUser } from "@/lib/auth-shim";
import {
  clearPendingWatchaPurchase, PENDING_WATCHA_PURCHASE_EVENT, readPendingWatchaPurchase,
} from "@/lib/commerce/pending-purchase";
import { nextPurchasePollDelay } from "@/lib/commerce/purchase-poll";
import { deriveWatchaReturnState } from "@/lib/commerce/watcha-return-state";

const MOUNT_CHECK_DELAY_MS = 1200;
const CHECK_TIMEOUT_MS = 15_000;

export function PendingWatchaPurchaseWatcher() {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const returnPage = usePathname() === "/payment/return";
  const budget = useRef({ intentId: "", attempts: 0, errors: 0, gaveUp: false });

  useEffect(() => {
    if (!userId || returnPage) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | null = null;

    const currentIntent = () =>
      active && auth.user?.id === userId ? readPendingWatchaPurchase(userId) : null;

    function schedule(initialDelay?: number) {
      const pending = currentIntent();
      if (!pending || document.visibilityState !== "visible") {
        clearTimeout(timer);
        timer = undefined;
        return;
      }
      if (budget.current.intentId !== pending.intentId) {
        budget.current = { intentId: pending.intentId, attempts: 0, errors: 0, gaveUp: false };
        clearTimeout(timer);
        timer = undefined;
        request?.abort();
      }
      const { attempts, errors } = budget.current;
      const delay = nextPurchasePollDelay(attempts, errors);
      // 轮询用尽还没核到：给一句明确结果，别让人对着弹窗干等
      if (delay === null) {
        if (!budget.current.gaveUp) {
          budget.current.gaveUp = true;
          clearPendingWatchaPurchase(pending.userId, pending.intentId);
          toast.error("还没核对到这笔付款。权益到账偶尔会延迟几分钟，可在会员中心刷新查看。");
        }
        return;
      }
      if (timer !== undefined || request) return;
      timer = setTimeout(() => {
        timer = undefined;
        void check();
      }, initialDelay ?? delay);
    }

    async function check() {
      const pending = currentIntent();
      if (!pending || document.visibilityState !== "visible") return;
      const current = budget.current;
      if (current.intentId !== pending.intentId) {
        schedule(0);
        return;
      }
      const controller = new AbortController();
      request = controller;
      current.attempts += 1;
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(CHECK_TIMEOUT_MS)]);
      try {
        const result = await fetchWatchaAccess(pending.sku, signal);
        if (signal.aborted || currentIntent()?.intentId !== pending.intentId) return;
        current.errors = 0;
        if (deriveWatchaReturnState(result, "", pending) === "available") {
          clearPendingWatchaPurchase(pending.userId, pending.intentId);
          toast.success(`购买成功 · 当前可用 ${result.remaining ?? 0} 次规划`);
          // 到账后把会员快照更新一遍，页面上的可用次数当场就变，不用退出重进
          void refreshMembership(pending.userId);
        }
      } catch {
        if (!controller.signal.aborted) current.errors += 1;
      } finally {
        request = null;
        schedule(current === budget.current ? undefined : 0);
      }
    }

    const onVisibility = () => schedule();
    const onPurchase = () => schedule(0);
    schedule(MOUNT_CHECK_DELAY_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onPurchase);
    window.addEventListener(PENDING_WATCHA_PURCHASE_EVENT, onPurchase);
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onPurchase);
      window.removeEventListener(PENDING_WATCHA_PURCHASE_EVENT, onPurchase);
    };
  }, [returnPage, userId]);

  return null;
}
