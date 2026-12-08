"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useSessionUser } from "@/lib/auth-shim";
import { StartGateModal } from "./start-gate-modal";

/**
 * 落地页主 CTA：未登录的新访客点「免费开始」先弹登录提醒，
 * 已登录账号直接进应用；已经是游客身份的不再重复打扰。
 */
export function StartGateCta({
  children,
  className,
  href = "/app",
}: {
  children: ReactNode;
  className?: string;
  href?: string;
}) {
  const user = useSessionUser((state) => state.auth.user);
  const [open, setOpen] = useState(false);

  // 有会话（含游客临时账号）就直接进应用，只有全新访客才先看到登录提醒。
  if (user) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? <StartGateModal open onClose={() => setOpen(false)} next={href} /> : null}
    </>
  );
}