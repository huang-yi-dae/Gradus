"use client";

import { useCallback, useRef, useState } from "react";
import { updatePlanArchive } from "@/lib/api/plan-archive";
import { planArchiveLabels } from "@/i18n/plan-archive";
import { getTaskRecord, patchTask } from "@/features/tasks/store";
import { useChinese } from "@/components/i18n/use-chinese";

export function usePlanArchive(notify: (message: string) => void) {
  const zh = useChinese();
  const labels = planArchiveLabels(zh);
  const pending = useRef(new Map<string, boolean>());
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const handleArchive = useCallback(async (taskId: string, archived: boolean) => {
    if (pending.current.has(taskId)) return false;
    pending.current.set(taskId, archived);
    setBusyIds((ids) => new Set(ids).add(taskId));
    const previous = getTaskRecord(taskId)?.archivedAt ?? null;
    // 恢复要等容量校验通过，期间保持归档状态及只读边界。
    if (archived) patchTask(taskId, { archivedAt: new Date() });
    try {
      const result = await updatePlanArchive(taskId, archived);
      if (!result.ok) {
        patchTask(taskId, { archivedAt: previous });
        notify(result.code === "TASK_LIMIT_REACHED" ? labels.limit
          : result.code === "PLAN_INCOMPLETE" ? labels.incomplete
          : result.code === "PLAN_NOT_FOUND" ? labels.notFound : labels.failed);
        return false;
      }
      patchTask(taskId, { archivedAt: result.archivedAt });
      notify(archived ? labels.archivedToast : labels.restoredToast);
      return true;
    } catch {
      patchTask(taskId, { archivedAt: previous });
      notify(labels.failed);
      return false;
    } finally {
      pending.current.delete(taskId);
      setBusyIds((ids) => { const next = new Set(ids); next.delete(taskId); return next; });
    }
  }, [labels, notify]);

  return { handleArchive, archiveBusyIds: busyIds };
}
