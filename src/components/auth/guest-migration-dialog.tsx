"use client";

import { Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import type { GuestPendingSummary } from "@/lib/api/account";

/** 登录完成后询问：要不要把游客账号里的任务迁移到当前账号。 */
export function GuestMigrationDialog({
  open,
  summary,
  busy,
  onMigrate,
  onDiscard,
  onClose,
}: {
  open: boolean;
  summary: GuestPendingSummary | null;
  busy: boolean;
  onMigrate: () => void;
  onDiscard: () => void;
  onClose: () => void;
}) {
  const tasks = summary?.tasks ?? 0;
  return (
    <Modal open={open} onClose={onClose} title="迁移游客账号的数据" width={448} layer="confirm" busy={busy}>
      <div className="space-y-4">
        <p className="text-sm leading-6 text-ink">
          游客账号里有 <strong>{tasks}</strong> 个学习任务和 <strong>{summary?.resources ?? 0}</strong> 条学习资源。要迁移到刚登录的账号吗？
        </p>
        <p className="text-caption leading-5 text-text-2">
          迁移会保留任务、资源、通知与剩余次数，并删除游客账号。选择不迁移会清除游客账号及其数据。
        </p>
        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          <Button type="button" variant="default" className="w-full sm:flex-1" disabled={busy} onClick={onMigrate}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            迁移到当前账号
          </Button>
          <Button type="button" variant="outline" className="w-full sm:flex-1" disabled={busy} onClick={onDiscard}>
            不迁移
          </Button>
        </div>
      </div>
    </Modal>
  );
}
