"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  fetchGuestPending,
  resolveGuestPending,
  type GuestPendingSummary,
} from "@/lib/api/account";
import { auth } from "@/lib/auth-shim";
import { onGuestMigrationCheck } from "@/lib/auth/guest-migration-signal";
import { GuestMigrationDialog } from "./guest-migration-dialog";

/**
 * 全局游客迁移提示。
 *
 * 触发点：
 *   - 站内邮箱登录/注册成功后（`requestGuestMigrationCheck()`）；
 *   - 观猹 OAuth 回跳带 `auth_success=1` / `guest_pending=1`。
 * 待迁移的游客 id 存在 httpOnly cookie 里，前端只能拿到计数。
 */
export function GuestMigrationHost() {
  const router = useRouter();
  const [summary, setSummary] = useState<GuestPendingSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    const res = await fetchGuestPending();
    if (!res.ok || !res.data.pending || !res.data.summary) return;
    setSummary(res.data.summary);
  }, []);

  useEffect(() => {
    return onGuestMigrationCheck(() => void check());
  }, [check]);

  // 观猹 OAuth 回跳到 `/?auth_success=1`：清掉一次性参数并查一次待迁移的游客账号。
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_success") !== "1" && params.get("guest_pending") !== "1") return;
    params.delete("auth_success");
    params.delete("guest_pending");
    const query = params.toString();
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
    const timer = window.setTimeout(() => void check(), 0);
    return () => window.clearTimeout(timer);
  }, [check]);

  async function settle(action: "migrate" | "discard") {
    setBusy(true);
    try {
      const res = await resolveGuestPending(action);
      if (!res.ok) {
        toast.error(res.message || "操作失败，请稍后再试");
        return;
      }
      const moved = res.data.summary?.tasks ?? 0;
      toast.success(
        action === "migrate" ? `已迁移 ${moved} 个任务和 ${res.data.summary?.resources ?? 0} 条资源` : "已保留当前账号，游客数据已清理",
      );
      setSummary(null);
      await auth.refresh();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <GuestMigrationDialog
      open={summary !== null}
      summary={summary}
      busy={busy}
      onMigrate={() => void settle("migrate")}
      onDiscard={() => void settle("discard")}
      onClose={() => setSummary(null)}
    />
  );
}
