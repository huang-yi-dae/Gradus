"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { getAuthConfig } from "@/lib/api/auth";
import { auth } from "@/lib/auth-shim";

/**
 * 「免费开始」前的登录提醒。
 * 主路径是登录/注册；底部保留「以游客身份体验」，不强迫新用户先开账号。
 */
export function StartGateModal({
  open,
  onClose,
  next = "/app",
}: {
  open: boolean;
  onClose: () => void;
  next?: string;
}) {
  const router = useRouter();
  const [watchaEnabled, setWatchaEnabled] = useState(false);

  useEffect(() => {
    if (!open) return;
    getAuthConfig()
      .then((res) => setWatchaEnabled(res.ok && Boolean(res.data.watchaEnabled)))
      .catch(() => {});
  }, [open]);

  const enterAsGuest = () => {
    onClose();
    router.push(next);
  };
  const openAuth = (mode: "login" | "register") => {
    onClose();
    window.setTimeout(() => void auth.login(mode), 0);
  };

  return (
    <Modal open={open} onClose={onClose} title="登录后开始你的学习计划" width={448}>
      <div className="space-y-4">
        <p className="text-sm leading-6 text-ink">
          计划、子任务和进度都会保存在账号里，换设备也能接着走；游客模式下只留在当前浏览器。
        </p>

        {watchaEnabled ? (
          <a
            href="/api/auth/oauth/watcha"
            className="flex w-full items-center justify-center gap-2 rounded-pill border border-ink bg-ink px-4 py-2.5 text-sm font-bold text-cream transition-opacity hover:opacity-90"
          >
            <Image src="/watcha-logo.svg" alt="观猹" width={18} height={18} />
            使用观猹账号登录
          </a>
        ) : null}

        <Button
          type="button"
          variant={watchaEnabled ? "outline" : "default"}
          className="w-full"
          onClick={() => openAuth("register")}
        >
          用邮箱注册或登录
        </Button>

        <div className="relative flex items-center justify-center pt-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-bd-card" />
          </div>
          <span className="relative bg-background px-2 text-[11px] text-text-2">或者</span>
        </div>

        <div className="space-y-2">
          <Button type="button" variant="ghost" className="w-full" onClick={enterAsGuest}>
            以游客身份体验
          </Button>
          <p className="text-center text-caption leading-5 text-text-2">
            游客数据只保存在当前浏览器，清理缓存后不可恢复；之后可在个人中心登录并迁移。
          </p>
        </div>
      </div>
    </Modal>
  );
}