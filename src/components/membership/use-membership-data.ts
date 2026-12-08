"use client";

/**
 * 订阅会员权益快照（见 lib/api/membership-store.ts）。
 *
 * 返回值里的 data 可能来自上一次的缓存，所以调用方可以立刻渲染；
 * loading 表示后台正在补刷，error 表示最近一次刷新失败。
 */

import { useEffect, useSyncExternalStore } from "react";

import {
  getMembershipSnapshot,
  refreshMembership,
  subscribeMembership,
  type MembershipSnapshot,
} from "@/lib/api/membership-store";
import { useSessionUser } from "@/lib/auth-shim";

export interface UseMembershipDataResult extends MembershipSnapshot {
  refresh: () => void;
}

export function useMembershipData(enabled = true): UseMembershipDataResult {
  const userId = useSessionUser((s) => s.auth.user?.id ?? null);
  const snapshot = useSyncExternalStore(
    subscribeMembership,
    getMembershipSnapshot,
    getMembershipSnapshot,
  );

  useEffect(() => {
    if (!enabled || !userId) return;
    void refreshMembership(userId);
  }, [enabled, userId]);

  // 扫码付款、切回标签页时余额往往已经变了：回到前台就补刷一次，免得用户退出重进
  useEffect(() => {
    if (!enabled || !userId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshMembership(userId);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [enabled, userId]);

  return {
    // 快照属于哪个账号就只给哪个账号看：本地缓存可能在换账号后仍是上一个用户的数据
    userId: snapshot.userId === userId ? snapshot.userId : userId,
    data: snapshot.userId === userId ? snapshot.data : null,
    loading: snapshot.userId === userId ? snapshot.loading : false,
    error: snapshot.userId === userId ? snapshot.error : false,
    refresh: () => {
      void refreshMembership(userId);
    },
  };
}
