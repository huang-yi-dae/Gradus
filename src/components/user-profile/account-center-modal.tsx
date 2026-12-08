"use client";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useChinese } from "@/components/i18n/use-chinese";

import React from "react";
import Link from "next/link";
import { Crown, KeyRound, LogOut, SlidersHorizontal, UserRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/icon-button";
import { loginEmail } from "@/lib/auth/account-validation";
import { openMembershipModalWithFeedback } from "@/components/membership/global-membership-modal";
import { useAppTheme } from "@/components/theme/theme-provider";
import { THEMES, type ThemeId } from "@/lib/theme-config";
import type { User } from "@/lib/db/schema";
import { TIER_CONFIGS, type MembershipTier } from "@/lib/membership/tiers";
import { UserInstructionForm } from "./user-instruction-form";
import { ProfileSettingsModal } from "./profile-settings-modal";
import { GuestUpgradeCard } from "./guest-upgrade-card";

interface AccountCenterModalProps {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: User;
  isAdmin: boolean;
}

/** 个人中心：汇集 Profile、Appearance、会员兑换与账户操作，不复制业务逻辑。 */
export function AccountCenterModal({ open, onClose, onLogout, user, isAdmin }: AccountCenterModalProps) {
  const zh = useChinese();
  const [profileOpen, setProfileOpen] = React.useState(false);
  const { themeId, setThemeId } = useAppTheme();
  const tier = (user.membershipTier || "free") as MembershipTier;
  const tierConfig = TIER_CONFIGS[tier] || TIER_CONFIGS.free;
  const displayName = zh && /^访客 [0-9a-f]{4}$/i.test(user.name ?? "") ? "访客" : user.name ?? user.email ?? "访客";
  const isGuest = /@anon\.local$/i.test(user.email ?? "");
  const openMembership = (tab: "overview" | "manage") => {
    onClose();
    window.setTimeout(() => openMembershipModalWithFeedback(tab), 0);
  };

  return (
    <Modal open={open} onClose={onClose} title="个人中心" eyebrow="PROFILE · APPEARANCE" width={560} layer="detail">
      <div className="space-y-6">
        <section className="flex items-center gap-3 rounded-card border border-bd-card bg-cream-light p-4">
          <Avatar name={displayName} src={user.avatarUrl} size={44} />
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-black text-ink">{displayName}</h3>
            <p className="truncate text-caption text-text-2">{loginEmail(user.email) || (user.watchaOpenId ? "观猹账号 · 未绑定邮箱" : "临时学习账户")}</p>
            <span className="mt-1 inline-flex rounded-pill bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-accent-ink">
              {isAdmin ? "系统管理员" : (zh ? tierConfig.name.split(" ")[0] : tierConfig.name)}
            </span>
          </div>
        </section>

        {isGuest ? <GuestUpgradeCard onLeave={onClose} /> : null}

        <section aria-labelledby="appearance-heading">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 id="appearance-heading" className="text-sm font-black text-ink">{zh ? "外观" : "Appearance"}</h3>
            {!zh && <span className="text-xs text-text-2">选择界面风格</span>}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label="界面风格">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const theme = THEMES[id];
              const selected = themeId === id;
              return (
                <button key={id} type="button" onClick={() => setThemeId(id)} aria-pressed={selected}
                  className="rounded-field border p-3 text-left transition-[border-color,scale] duration-150 hover:scale-[1.01] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  style={{ background: theme.soft, borderColor: selected ? theme.accent : theme.border, boxShadow: selected ? `0 0 0 1px ${theme.accent}` : undefined }}>
                  <span className="flex items-center gap-2">
                    <span className="size-3 rounded-full" style={{ background: theme.accent }} aria-hidden="true" />
                    <span className="truncate text-xs font-black" style={{ color: theme.ink }}>{zh ? theme.name.split(" (")[0] : theme.nameEn}</span>
                  </span>
                  {!zh && <span className="mt-1 block truncate text-[10px]" style={{ color: theme.muted }}>{theme.name}</span>}
                </button>
              );
            })}
          </div>
        </section>

        <LanguageSwitcher />

        <UserInstructionForm key={user.id} userId={user.id} />

        <section aria-label="账户服务" className="overflow-hidden rounded-card border border-bd-card">
          <button type="button" onClick={() => setProfileOpen(true)}
            className="flex min-h-11 w-full items-center gap-3 border-b border-bd-card px-4 text-left text-body font-semibold text-ink transition-colors hover:bg-cream-light focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent">
            <UserRound size={16} className="shrink-0 text-text-2" aria-hidden="true" />
            <span className="flex-1">资料与账号</span><span className="text-body-sm font-medium text-text-2">头像 · 邮箱 · 密码</span>
          </button>
          <button type="button" onClick={() => openMembership("overview")}
            className="flex min-h-11 w-full items-center gap-3 border-b border-bd-card px-4 text-left text-sm font-semibold text-ink transition-colors hover:bg-cream-light focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent">
            <Crown size={16} className="shrink-0 text-accent" aria-hidden="true" />
            <span className="flex-1">{zh ? "会员与兑换码" : "Membership / 兑换码"}</span><span className="text-xs font-medium text-text-2">配额与权益</span>
          </button>
          {isAdmin ? (
            <button type="button" onClick={() => openMembership("manage")}
              className="flex min-h-11 w-full items-center gap-3 border-b border-bd-card px-4 text-left text-sm font-semibold text-ink transition-colors hover:bg-cream-light focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent">
              <KeyRound size={16} className="shrink-0 text-warning" aria-hidden="true" />
              <span className="flex-1">激活码管理</span><span className="text-xs font-medium text-text-2">管理员</span>
            </button>
          ) : null}
          {isAdmin ? (
            <Link href="/admin/providers" className={buttonVariants({ variant: "ghost", className: "w-full justify-start rounded-none px-4 text-body" })}>
              <SlidersHorizontal size={16} aria-hidden="true" />服务调用顺序
            </Link>
          ) : null}
        </section>

        <button type="button" onClick={onLogout}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-field border border-bd-card text-sm font-semibold text-text-2 transition-colors hover:border-error hover:bg-error-soft hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          <LogOut size={16} aria-hidden="true" />退出登录
        </button>
      </div>
      {profileOpen ? <ProfileSettingsModal key={`${user.id}-${user.name ?? ""}`} open onClose={() => setProfileOpen(false)} user={user} /> : null}
    </Modal>
  );
}
