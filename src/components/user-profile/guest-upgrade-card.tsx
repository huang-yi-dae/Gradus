"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { getAuthConfig } from "@/lib/api/auth";
import { auth } from "@/lib/auth-shim";

/**
 * 个人中心里的游客升级卡：
 * 观猹登录 / 注册新账号 / 已有账号登录，登录后由全局提示询问是否迁移游客数据。
 */
export function GuestUpgradeCard({ onLeave }: { onLeave: () => void }) {
  const [watchaEnabled, setWatchaEnabled] = useState(false);

  useEffect(() => {
    getAuthConfig()
      .then((res) => setWatchaEnabled(res.ok && Boolean(res.data.watchaEnabled)))
      .catch(() => {});
  }, []);

  const openAuth = (mode: "login" | "register") => {
    onLeave();
    window.setTimeout(() => void auth.login(mode), 0);
  };

  return (
    <section aria-labelledby="guest-upgrade-heading" className="space-y-3 rounded-card border border-bd-card bg-cream-light p-4">
      <div>
        <h3 id="guest-upgrade-heading" className="text-sm font-black text-ink">当前是游客身份</h3>
        <p className="mt-1 text-caption leading-5 text-text-2">
          任务只保存在这台设备。登录或注册后，可以把游客账号里的任务一起迁移过去，换设备也能继续。
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {watchaEnabled ? (
          <a href="/api/auth/oauth/watcha" className={buttonVariants({ variant: "default", size: "sm" })}>
            <Image src="/watcha-logo.svg" alt="" width={16} height={16} aria-hidden="true" />
            使用观猹登录
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => openAuth("register")}
          className={buttonVariants({ variant: watchaEnabled ? "outline" : "default", size: "sm" })}
        >
          注册新账号
        </button>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          已有账号登录
        </button>
      </div>
    </section>
  );
}