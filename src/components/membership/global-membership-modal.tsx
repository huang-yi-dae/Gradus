"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { hydrateMembershipSnapshot, refreshMembership } from "@/lib/api/membership-store";
import { useSessionUser } from "@/lib/auth-shim";
import {
  openMembershipModal,
  registerOpenMembership,
  type MembershipModalTab,
} from "./membership-modal-registry";

const MembershipModal = dynamic(
  () => import("./membership-modal").then((m) => m.MembershipModal),
  { ssr: false },
);

export { openMembershipModal, type MembershipModalTab };

/**
 * 全局会员中心弹层：仅在打开时按需加载弹层主体，后台权益刷新延后到浏览器空闲时段，
 * 避免抢占首屏渲染与核心任务接口带宽。
 */
export function GlobalMembershipModal() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<MembershipModalTab>("overview");
  const userId = useSessionUser((s) => s.auth.user?.id ?? null);

  useEffect(() => {
    if (!userId) return;
    hydrateMembershipSnapshot(userId);
    const run = () => { void refreshMembership(userId); };
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(run, 800);
    return () => clearTimeout(timer);
  }, [userId]);

  useEffect(() => {
    registerOpenMembership((initialTab) => {
      if (initialTab) setTab(initialTab);
      setOpen(true);
    });
    return () => registerOpenMembership(null);
  }, []);

  if (!open) return null;

  return (
    <MembershipModal
      open={open}
      initialTab={tab}
      onClose={() => setOpen(false)}
    />
  );
}

/** 带可见反馈的打开入口：入口未就绪时提示一次，而不是静默失败 */
export function openMembershipModalWithFeedback(tab?: MembershipModalTab): void {
  const opened = openMembershipModal(tab);
  if (!opened) toast.info("会员中心正在加载，请稍候再试一次");
}
