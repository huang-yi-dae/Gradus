"use client";

import * as React from "react";
import { ArrowRightLeft, KeyRound, RefreshCw, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/utils/utils";

type AdminUser = {
  id: string;
  email: string | null;
  name: string | null;
  status: string;
  membershipTier: string;
  membershipExpiresAt: string | null;
  createdAt: string;
  taskCount: number;
  creditBalance: number;
};

type DetailUser = AdminUser & {
  bannedReason: string | null;
  bannedAt: string | null;
  lastUsageDate: string | null;
};

type DetailTask = {
  id: string;
  title: string;
  status: string;
  totalDays: number;
  createdAt: string;
  archivedAt: string | null;
};

type DetailUsageRow = {
  id: string;
  createdAt: string;
  kind: string;
  provider: string;
  model: string | null;
  status: string;
};

type UserDetail = {
  user: DetailUser;
  tasks: DetailTask[];
  usage: {
    totals: {
      calls: number;
      failures: number;
      promptTokens: number;
      cachedTokens: number;
      completionTokens: number;
      avgLatencyMs: number;
    } | null;
    recent: DetailUsageRow[];
  };
};

const TIER_LABEL: Record<string, string> = {
  free: "普通",
  pro: "专业版",
  premium: "尊享版",
};

const KIND_LABEL: Record<string, string> = {
  chat: "对话",
  analyze: "规划分析",
  search: "资源检索",
  other: "其他",
};

function formatTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 原生 select 也走同一套描边 token，避免后台出现浏览器默认样式。 */
const selectClass =
  "h-11 rounded-field border border-bd-field bg-cream-light px-3 text-caption text-ink outline-none focus:border-ink focus:bg-popover";

export function UserAdmin() {
  const [queryInput, setQueryInput] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [includeTemp, setIncludeTemp] = React.useState(false);
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [detailId, setDetailId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<UserDetail | null>(null);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [detailNonce, setDetailNonce] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminUser | null>(null);
  const [switchTarget, setSwitchTarget] = React.useState<AdminUser | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/users?q=${encodeURIComponent(query)}&limit=100${includeTemp ? "&includeTemp=1" : ""}`,
          { cache: "no-store" },
        );
        const data = (await res.json()) as { ok?: boolean; users?: AdminUser[]; error?: string };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setUsers([]);
          setError(data.error ?? "读取账号列表失败");
        } else {
          setUsers(data.users ?? []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "网络异常，请稍后重试");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, nonce, includeTemp]);

  React.useEffect(() => {
    if (!detailId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/users/${detailId}`, { cache: "no-store" });
        const data = (await res.json()) as (UserDetail & { ok?: boolean; error?: string });
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setDetailError(data.error ?? "读取账号详情失败");
        } else {
          setDetail({ user: data.user, tasks: data.tasks ?? [], usage: data.usage });
          setDetailError(null);
        }
      } catch (err) {
        if (!cancelled) setDetailError(err instanceof Error ? err.message : "网络异常，请稍后重试");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [detailId, detailNonce]);

  const refresh = React.useCallback(() => {
    setLoading(true);
    setNonce((n) => n + 1);
  }, []);

  const refreshDetail = React.useCallback(() => {
    setDetailNonce((n) => n + 1);
    setNonce((n) => n + 1);
  }, []);

  async function runAction(userId: string, body: Record<string, unknown>, fallback: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? fallback);
        return false;
      }
      setNotice(data.message ?? fallback);
      refreshDetail();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "网络异常，请稍后重试");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "删除失败");
        return;
      }
      setNotice(data.message ?? "账号已删除");
      setDeleteTarget(null);
      setDetailId(null);
      setDetail(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "网络异常，请稍后重试");
    } finally {
      setBusy(false);
    }
  }

  async function switchIdentity() {
    if (!switchTarget) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${switchTarget.id}/session`, { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; redirect?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "切换身份失败");
        setSwitchTarget(null);
        return;
      }
      window.location.href = data.redirect ?? "/app";
    } catch (err) {
      setError(err instanceof Error ? err.message : "网络异常，请稍后重试");
      setSwitchTarget(null);
    } finally {
      setBusy(false);
    }
  }

  function openDetail(user: AdminUser) {
    setDetailId(user.id);
    setDetail(null);
    setDetailError(null);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-bd-card bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setLoading(true);
              setQuery(queryInput.trim());
              setNonce((n) => n + 1);
            }}
          >
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-3"
              />
              <Input
                value={queryInput}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder="按邮箱、昵称或用户 ID 搜索"
                className="h-10 w-[260px] pl-9 text-caption"
                aria-label="搜索账号"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              搜索
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={refresh}
              disabled={loading}
            >
              <RefreshCw size={14} aria-hidden="true" className={cn(loading && "animate-spin")} />
              刷新
            </Button>
            <label className="flex items-center gap-1.5 text-micro text-text-2">
              <input
                type="checkbox"
                checked={includeTemp}
                onChange={(event) => setIncludeTemp(event.target.checked)}
                className="size-3.5 accent-ink"
              />
              包含访客临时账号
            </label>
          </form>

          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <UserPlus size={15} aria-hidden="true" />
            新建测试账号
          </Button>
        </div>

        {notice ? (
          <p className="mt-3 rounded-field border border-success/20 bg-success-soft px-3 py-2 text-caption text-success">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 rounded-field border border-error/20 bg-error-soft px-3 py-2 text-caption text-error">
            {error}
          </p>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-card border border-bd-card bg-card">
        <div className="flex items-center justify-between border-b border-bd-card px-4 py-3 sm:px-5">
          <h2 className="text-caption font-bold text-ink">账号列表</h2>
          <span className="text-micro text-text-3">
            {loading ? "读取中…" : `共 ${users.length} 条`}
          </span>
        </div>

        {users.length === 0 && !loading ? (
          <p className="px-4 py-10 text-center text-caption text-text-2 sm:px-5">
            没有匹配的账号。换一个关键词，或先新建一个测试账号。
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-caption">
              <thead>
                <tr className="bg-cream-light text-left text-micro tracking-wide text-text-3">
                  <th className="px-4 py-2.5 font-medium sm:px-5">账号</th>
                  <th className="px-3 py-2.5 font-medium">状态</th>
                  <th className="px-3 py-2.5 font-medium">会员</th>
                  <th className="px-3 py-2.5 font-medium">任务</th>
                  <th className="px-3 py-2.5 font-medium">额度</th>
                  <th className="px-3 py-2.5 font-medium">注册</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-5">操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-bd-card align-middle">
                    <td className="px-4 py-3 sm:px-5">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">{user.name || "未命名"}</p>
                        <p className="truncate text-micro text-text-3">{user.email || user.id}</p>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={user.status} />
                    </td>
                    <td className="px-3 py-3 text-text-2">
                      {TIER_LABEL[user.membershipTier] ?? user.membershipTier}
                      {user.membershipExpiresAt ? (
                        <span className="ml-1 text-micro text-text-3">
                          至 {formatDate(user.membershipExpiresAt)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-text-2">{user.taskCount}</td>
                    <td className="px-3 py-3 text-text-2">{user.creditBalance}</td>
                    <td className="px-3 py-3 text-text-3">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-right sm:px-5">
                      <Button type="button" variant="secondary" size="xs" onClick={() => openDetail(user)}>
                        详情与处理
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateAccountModal
        open={createOpen}
        busy={busy}
        onClose={() => setCreateOpen(false)}
        onCreated={(message) => {
          setCreateOpen(false);
          setNotice(message);
          refresh();
        }}
        onError={(message) => setError(message)}
        setBusy={setBusy}
      />

      <Modal
        open={Boolean(detailId)}
        onClose={() => {
          setDetailId(null);
          setDetail(null);
        }}
        title={detail ? `${detail.user.name || "未命名"} · 账号处理` : "账号处理"}
        eyebrow={detail?.user.email ?? detailId ?? undefined}
        icon={
          <span className="grid size-[34px] flex-none place-items-center rounded-field border border-bd-card bg-cream-light text-ink">
            <ShieldCheck size={16} aria-hidden="true" />
          </span>
        }
        width={760}
      >
        {detailError ? (
          <p className="rounded-field border border-error/20 bg-error-soft px-3 py-2 text-caption text-error">
            {detailError}
          </p>
        ) : null}

        {!detail && !detailError ? (
          <p className="py-8 text-center text-caption text-text-2">读取中…</p>
        ) : null}

        {detail ? (
          <div className="space-y-5">
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="状态" value={detail.user.status === "banned" ? "已停用" : "正常"} />
              <Metric
                label="会员"
                value={`${TIER_LABEL[detail.user.membershipTier] ?? detail.user.membershipTier}${
                  detail.user.membershipExpiresAt ? ` · ${formatDate(detail.user.membershipExpiresAt)}` : ""
                }`}
              />
              <Metric label="任务数" value={String(detail.user.taskCount)} />
              <Metric label="剩余额度" value={String(detail.user.creditBalance)} />
            </section>

            <section className="space-y-2">
              <SectionTitle>最近任务</SectionTitle>
              {detail.tasks.length === 0 ? (
                <p className="text-caption text-text-3">这个账号还没有任务。</p>
              ) : (
                <ul className="divide-y divide-bd-card rounded-field border border-bd-card">
                  {detail.tasks.slice(0, 6).map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="min-w-0 truncate text-caption text-ink">{task.title}</span>
                      <span className="shrink-0 text-micro text-text-3">
                        {task.archivedAt ? "已归档" : task.status} · {formatDate(task.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <SectionTitle>调用记录</SectionTitle>
              {detail.usage.totals ? (
                <p className="text-micro text-text-3">
                  共 {detail.usage.totals.calls} 次调用 · 失败 {detail.usage.totals.failures} 次 · 缓存命中 token{" "}
                  {detail.usage.totals.cachedTokens}
                </p>
              ) : (
                <p className="text-caption text-text-3">暂时读不到调用记录。</p>
              )}
              {detail.usage.recent.length > 0 ? (
                <ul className="divide-y divide-bd-card rounded-field border border-bd-card">
                  {detail.usage.recent.slice(0, 6).map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="min-w-0 truncate text-caption text-ink">
                        {KIND_LABEL[row.kind] ?? row.kind} · {row.provider}
                        {row.model ? ` / ${row.model}` : ""}
                      </span>
                      <span className="shrink-0 text-micro text-text-3">
                        {row.status} · {formatTime(row.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="space-y-3">
              <SectionTitle>账号处理</SectionTitle>

              <ResetPasswordBlock
                disabled={busy}
                onSubmit={async (password) => {
                  const ok = await runAction(
                    detail.user.id,
                    { action: "reset_password", password },
                    "密码已重置",
                  );
                  return ok;
                }}
              />

              <MembershipBlock
                disabled={busy}
                tier={detail.user.membershipTier}
                onSubmit={async (tier, days) =>
                  runAction(detail.user.id, { action: "membership", tier, days }, "会员信息已更新")
                }
              />

              <CreditsBlock
                disabled={busy}
                onSubmit={async (amount) =>
                  runAction(detail.user.id, { action: "credits", amount }, "额度已补充")
                }
              />

              <BanBlock
                disabled={busy}
                banned={detail.user.status === "banned"}
                reason={detail.user.bannedReason}
                onBan={async (reason) =>
                  runAction(detail.user.id, { action: "ban", reason: reason || undefined }, "账号已停用")
                }
                onUnban={async () => runAction(detail.user.id, { action: "unban" }, "账号已恢复")}
              />

              {isGuestAccount(detail.user) ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-field border border-bd-card bg-cream-light px-3 py-2.5">
                  <p className="max-w-[440px] text-micro text-text-2">
                    访客临时账号没有密码。切换后当前管理员会话会被替换，回后台需要重新登录。
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    disabled={busy}
                    onClick={() => setSwitchTarget(detail.user)}
                  >
                    <ArrowRightLeft size={13} aria-hidden="true" />
                    以访客身份进入工作区
                  </Button>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-field border border-error/20 bg-error-soft px-3 py-2.5">
                <p className="text-micro text-error">
                  删除会连同任务、额度、通知一起移除，无法恢复。
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  size="xs"
                  disabled={busy}
                  onClick={() => setDeleteTarget(detail.user)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  删除账号
                </Button>
              </div>
            </section>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(switchTarget)}
        onClose={() => setSwitchTarget(null)}
        onConfirm={switchIdentity}
        title="切换到访客身份？"
        message={
          switchTarget
            ? `将以 ${switchTarget.name || switchTarget.email || switchTarget.id} 的身份打开工作区，当前管理员会话会被替换。`
            : undefined
        }
        hint="看完访客界面后，用管理员邮箱重新登录即可回到后台。"
        confirmLabel="切换过去"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="删除这个账号？"
        message={
          deleteTarget
            ? `${deleteTarget.email || deleteTarget.id} 的任务与额度会一起删除，无法恢复。`
            : undefined
        }
        hint="建议先停用观察一段时间，确认不需要后再删除。"
        confirmLabel="确认删除"
        destructive
      />
    </div>
  );
}

function isGuestAccount(user: { email: string | null }): boolean {
  return Boolean(
    user.email && (user.email.startsWith("temp-") || user.email.includes("@anon.local")),
  );
}

function StatusPill({ status }: { status: string }) {
  const banned = status === "banned";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-2.5 py-1 text-micro",
        banned
          ? "border-error/20 bg-error-soft text-error"
          : "border-bd-card bg-cream-light text-text-2",
      )}
    >
      {banned ? "已停用" : "正常"}
    </span>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-field border border-bd-card bg-cream-light px-3 py-2.5">
      <p className="text-micro text-text-3">{label}</p>
      <p className="mt-0.5 truncate text-caption font-bold text-ink">{value}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-caption font-bold text-ink">{children}</h3>;
}

function ActionRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-field border border-bd-card px-3 py-2.5">
      <p className="mb-2 text-micro text-text-3">{title}</p>
      {children}
    </div>
  );
}

function ResetPasswordBlock({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (password: string) => Promise<boolean>;
}) {
  const [password, setPassword] = React.useState("");
  const [pending, setPending] = React.useState(false);

  return (
    <ActionRow title="重置密码（旧会话会立即失效）">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="新密码，至少 8 位"
          className="h-10 w-[240px] text-caption"
          autoComplete="new-password"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || pending || password.trim().length < 8}
          onClick={async () => {
            setPending(true);
            const ok = await onSubmit(password.trim());
            if (ok) setPassword("");
            setPending(false);
          }}
        >
          <KeyRound size={14} aria-hidden="true" />
          重置
        </Button>
      </div>
    </ActionRow>
  );
}

function MembershipBlock({
  disabled,
  tier,
  onSubmit,
}: {
  disabled: boolean;
  tier: string;
  onSubmit: (tier: "free" | "pro" | "premium", days: number) => Promise<boolean>;
}) {
  const [value, setValue] = React.useState<"free" | "pro" | "premium">(
    tier === "pro" || tier === "premium" ? tier : "free",
  );
  const [days, setDays] = React.useState("30");
  const [pending, setPending] = React.useState(false);
  const dayCount = Number(days);

  return (
    <ActionRow title="会员等级与有效期">
      <div className="flex flex-wrap items-center gap-2">
        <select
          className={selectClass}
          value={value}
          onChange={(event) => setValue(event.target.value as "free" | "pro" | "premium")}
          aria-label="会员等级"
        >
          <option value="free">普通</option>
          <option value="pro">专业版</option>
          <option value="premium">尊享版</option>
        </select>
        <Input
          type="number"
          min={0}
          max={3650}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          className="h-11 w-[120px] text-caption"
          aria-label="有效天数"
          disabled={value === "free"}
        />
        <span className="text-micro text-text-3">天</span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || pending || (value !== "free" && (!Number.isFinite(dayCount) || dayCount < 1))}
          onClick={async () => {
            setPending(true);
            await onSubmit(value, value === "free" ? 0 : Math.round(dayCount));
            setPending(false);
          }}
        >
          保存
        </Button>
      </div>
    </ActionRow>
  );
}

function CreditsBlock({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (amount: number) => Promise<boolean>;
}) {
  const [amount, setAmount] = React.useState("10");
  const [pending, setPending] = React.useState(false);
  const count = Number(amount);

  return (
    <ActionRow title="补充 AI 规划次数">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="number"
          min={1}
          max={100000}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="h-10 w-[140px] text-caption"
          aria-label="补充次数"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || pending || !Number.isFinite(count) || count < 1}
          onClick={async () => {
            setPending(true);
            await onSubmit(Math.round(count));
            setPending(false);
          }}
        >
          补充
        </Button>
      </div>
    </ActionRow>
  );
}

function BanBlock({
  disabled,
  banned,
  reason,
  onBan,
  onUnban,
}: {
  disabled: boolean;
  banned: boolean;
  reason: string | null;
  onBan: (reason: string) => Promise<boolean>;
  onUnban: () => Promise<boolean>;
}) {
  const [value, setValue] = React.useState("");
  const [pending, setPending] = React.useState(false);

  return (
    <ActionRow title={banned ? `已停用${reason ? `：${reason}` : ""}` : "停用账号（停用后无法登录与调用接口）"}>
      {banned ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || pending}
          onClick={async () => {
            setPending(true);
            await onUnban();
            setPending(false);
          }}
        >
          恢复账号
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="停用原因（可选）"
            className="h-10 w-[260px] text-caption"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={disabled || pending}
            onClick={async () => {
              setPending(true);
              const ok = await onBan(value.trim());
              if (ok) setValue("");
              setPending(false);
            }}
          >
            停用
          </Button>
        </div>
      )}
    </ActionRow>
  );
}

function CreateAccountModal(props: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onCreated: (message: string) => void;
  onError: (message: string) => void;
  setBusy: (value: boolean) => void;
}) {
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      busy={props.busy}
      title="新建测试账号"
      eyebrow="用于验收、演示与问题复现"
      icon={
        <span className="grid size-[34px] flex-none place-items-center rounded-field border border-bd-card bg-cream-light text-ink">
          <UserPlus size={16} aria-hidden="true" />
        </span>
      }
      width={520}
    >
      <CreateAccountForm {...props} />
    </Modal>
  );
}

function CreateAccountForm({
  busy,
  onClose,
  onCreated,
  onError,
  setBusy,
}: {
  busy: boolean;
  onClose: () => void;
  onCreated: (message: string) => void;
  onError: (message: string) => void;
  setBusy: (value: boolean) => void;
}) {
  const [accountType, setAccountType] = React.useState<"normal" | "temp">("normal");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [tier, setTier] = React.useState<"free" | "pro" | "premium">("free");
  const [days, setDays] = React.useState("30");
  const [credits, setCredits] = React.useState("10");

  const isTemp = accountType === "temp";
  const dayCount = Number(days);
  const creditCount = Number(credits);
  const canSubmit = isTemp
    ? true
    : email.trim().length > 2 &&
      password.trim().length >= 8 &&
      Number.isFinite(creditCount) &&
      creditCount >= 0 &&
      (tier === "free" || (Number.isFinite(dayCount) && dayCount >= 1));

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          email: isTemp ? undefined : email.trim(),
          password: isTemp ? undefined : password.trim(),
          name: name.trim() || undefined,
          membershipTier: isTemp ? "free" : tier,
          membershipDays: isTemp || tier === "free" ? 0 : Math.round(dayCount),
          credits: isTemp ? 0 : Math.round(creditCount),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: AdminUser; error?: string };
      if (!res.ok || !data.ok) {
        onError(data.error ?? "创建账号失败");
        return;
      }
      onCreated(
        isTemp
          ? `已创建访客临时账号 ${data.user?.email ?? ""}`
          : `已创建测试账号 ${data.user?.email ?? email.trim()}`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : "网络异常，请稍后重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
        <fieldset className="space-y-1.5">
          <legend className="text-micro text-text-3">账号类型</legend>
          <div className="flex flex-wrap gap-2">
            {([
              { value: "normal", label: "普通用户", hint: "邮箱加密码，可正常登录" },
              { value: "temp", label: "临时用户", hint: "无密码，访客身份，用完可删" },
            ] as const).map((option) => {
              const active = accountType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAccountType(option.value)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-field border px-3 py-2 text-left transition-colors duration-150",
                    active
                      ? "border-ink bg-cream-light text-ink"
                      : "border-bd-card bg-card text-text-2 hover:border-bd-check",
                  )}
                >
                  <span className="block text-caption font-bold">{option.label}</span>
                  <span className="block text-micro text-text-3">{option.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {isTemp ? (
          <p className="rounded-field border border-bd-card bg-cream-light px-3 py-2 text-micro leading-relaxed text-text-2">
            临时用户没有密码和邮箱，创建后可在详情里切换到该身份，用来复现访客能看到的界面与配额。
          </p>
        ) : null}

        {isTemp ? null : (
          <>
            <label className="block space-y-1">
              <span className="text-micro text-text-3">邮箱</span>
              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="test-01@example.com"
                className="h-11 text-caption"
                autoComplete="off"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-micro text-text-3">初始密码（至少 8 位）</span>
              <Input
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Gradus-test-2026"
                className="h-11 text-caption"
                autoComplete="new-password"
              />
            </label>
          </>
        )}

        <label className="block space-y-1">
          <span className="text-micro text-text-3">昵称（可选）</span>
          <Input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={isTemp ? "留空则显示「临时测试账号」" : "测试同学"}
            className="h-11 text-caption"
          />
        </label>

        {isTemp ? null : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-micro text-text-3">会员等级</span>
                <select
                  className={cn(selectClass, "w-full")}
                  value={tier}
                  onChange={(event) => setTier(event.target.value as "free" | "pro" | "premium")}
                >
                  <option value="free">普通</option>
                  <option value="pro">专业版</option>
                  <option value="premium">尊享版</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-micro text-text-3">有效天数</span>
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                  className="h-11 text-caption"
                  disabled={tier === "free"}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-micro text-text-3">赠送 AI 规划次数</span>
              <Input
                type="number"
                min={0}
                max={100000}
                value={credits}
                onChange={(event) => setCredits(event.target.value)}
                className="h-11 text-caption"
              />
            </label>
          </>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-bd-card pt-3">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="button" size="sm" onClick={submit} disabled={busy || !canSubmit}>
            创建
          </Button>
        </div>
    </div>
  );
}
