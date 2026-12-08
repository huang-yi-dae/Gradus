"use client";

/**
 * 会员权益 / 规划次数的客户端缓存。
 *
 * 会员中心和新建目标弹窗都要这份数据，之前每处各自 fetchUserMembership()：
 * 打开弹窗先白屏等接口，付款到账后也没有谁去通知它们重新取。这里收成一份可订阅的
 * 快照：先用上一次确认过的数据渲染，再在后台补刷；刷新完成时所有订阅者一起更新。
 */

import { fetchUserMembership, type MembershipResponse } from "./membership";

export interface MembershipSnapshot {
  /** 这份快照属于哪个用户；换账号后旧数据不再复用 */
  userId: string | null;
  data: MembershipResponse | null;
  loading: boolean;
  error: boolean;
}

const EMPTY: MembershipSnapshot = { userId: null, data: null, loading: false, error: false };

let snapshot: MembershipSnapshot = EMPTY;
const listeners = new Set<() => void>();
let inflight: { userId: string; promise: Promise<MembershipResponse | null> } | null = null;

function emit(next: MembershipSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function subscribeMembership(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMembershipSnapshot(): MembershipSnapshot {
  return snapshot;
}

/** 上一次确认过的数据：有就直接渲染，不用等接口 */
export function readMembershipCache(userId: string | null): MembershipResponse | null {
  if (!userId || snapshot.userId !== userId) return null;
  return snapshot.data;
}

/** 丢掉缓存（换账号、退出登录时用） */
export function resetMembershipStore(): void {
  inflight = null;
  emit(EMPTY);
}

export function refreshMembership(userId: string | null): Promise<MembershipResponse | null> {
  if (!userId) return Promise.resolve(null);
  if (inflight && inflight.userId === userId) return inflight.promise;

  const cached = readMembershipCache(userId);
  emit({ userId, data: cached, loading: true, error: false });

  const promise = fetchUserMembership()
    .then((data) => {
      if (snapshot.userId !== userId) return data;
      emit({
        userId,
        data: data ?? cached,
        loading: false,
        error: data === null,
      });
      return data;
    })
    .finally(() => {
      if (inflight?.userId === userId) inflight = null;
    });

  inflight = { userId, promise };
  return promise;
}
