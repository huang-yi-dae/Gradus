"use client";

import { useChinese } from "@/components/i18n/use-chinese";
import { displayError } from "@/lib/i18n/display-error";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { auth, useSessionUser } from "@/lib/auth-shim";
import {
  getTask,
  updateTaskTagsApi,
  updateTaskStatusApi,
  type TaskWithSubtasks,
} from "@/lib/api/tasks";
import { toggleSubtaskMutation } from "@/features/tasks/mutations";
import {
  getTaskRecord,
  patchTask,
  upsertTaskWithSubtasks,
} from "@/features/tasks/store";
import { useTaskById } from "@/features/tasks/use-tasks";
import { BrandPageShell } from "./brand-page-shell";
import { DetailNotice } from "./detail-notice";
import { TaskDetailScreen } from "./task-detail-screen";
import { TaskDetailSkeleton } from "./task-detail-skeleton";
import { todayOffsetOf } from "./task-dates";
import { buildSubtaskViews, type SubtaskView } from "./subtask-view-model";
import { useToast } from "@/components/home/use-toast";
import { offerTimeFeedback } from "@/components/home/time-feedback-toast";

interface TaskDetailPageProps {
  taskId: string;
  /** 服务端首屏预取的任务数据，消除直达详情页的客户端请求瀑布 */
  initialTask?: TaskWithSubtasks | null;
}

/**
 * 屏二的数据容器：读取任务、乐观更新勾选与标签、鉴权与空态兜底。
 * 优先复用服务端预取数据或客户端 store 缓存，实现零白屏切换并在后台静默同步。
 */
export function TaskDetailPage({ taskId, initialTask = null }: TaskDetailPageProps) {
  const zh = useChinese();
  const { t } = useTranslation();
  const user = useSessionUser((s) => s.auth.user);
  const storeTask = useTaskById(taskId);
  const task = storeTask ?? (initialTask?.id === taskId ? initialTask : undefined);
  const [fetching, setFetching] = useState(!task);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [sel, setSel] = useState<{ taskId: string; id: string | null; dismissed: boolean }>({
    taskId,
    id: null,
    dismissed: false,
  });
  const pinnedId = sel.taskId === taskId ? sel.id : null;
  const dismissed = sel.taskId === taskId ? sel.dismissed : false;

  // 将服务端预取数据写入客户端 store，保证后续乐观更新与状态级联生效
  useEffect(() => {
    if (initialTask && initialTask.id === taskId) {
      upsertTaskWithSubtasks(initialTask);
    }
  }, [initialTask, taskId]);

  // 依赖 user?.id（稳定字符串）而非 user 对象：避免每次渲染重建 user 引用导致死循环。
  const userId = user?.id;
  const hasInitialForTask = initialTask?.id === taskId;
  useEffect(() => {
    if (!userId || hasInitialForTask) return;
    let cancelled = false;
    getTask(taskId)
      .then((data) => {
        if (!cancelled) {
          setFetching(false);
          setError(null);
          upsertTaskWithSubtasks(data);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setFetching(false);
          setError(e.message);
        }
      });
    return () => { cancelled = true; };
  }, [taskId, userId, hasInitialForTask]);

  const todayOffset = useMemo(() => todayOffsetOf(task?.startDate), [task?.startDate]);
  const views = useMemo(
    () => buildSubtaskViews(task?.subtasks ?? [], task?.startDate, todayOffset),
    [task, todayOffset]
  );

  const selectedView: SubtaskView | null = useMemo(() => {
    if (dismissed) return null;
    if (pinnedId) return views.find((v) => v.subtask.id === pinnedId) ?? null;
    return views.find((v) => v.state === "live") ?? views[0] ?? null;
  }, [views, pinnedId, dismissed]);

  const handleToggle = useCallback(
    async (subtaskId: string, current: boolean) => {
      // 打卡统一走 features/tasks/mutations：乐观 + 回滚 + 任务状态级联 + stats 增量，
      // store 广播即刷新本页甘特/清单/详情面板。
      const outcome = await toggleSubtaskMutation({
        taskId,
        subtaskId,
        current,
        notify: showToast,
        messages: {
          markDoneFailed: t("home.toast.markDoneFailed", "标记完成失败，已恢复原状态"),
          markUndoneFailed: t("home.toast.markUndoneFailed", "取消完成失败，已恢复原状态"),
          taskStatusFailed: t("home.toast.taskStatusFailed", "任务状态更新失败，已恢复原状态"),
        },
      });
      if (outcome.ok) offerTimeFeedback(subtaskId);
    },
    [taskId, showToast, t]
  );

  const handleUpdateTags = useCallback(
    async (newTags: string[]) => {
      const cur = getTaskRecord(taskId);
      if (!cur) return;
      const oldTags = cur.tags;
      // 乐观更新
      patchTask(taskId, { tags: JSON.stringify(newTags) });
      try {
        await updateTaskTagsApi(taskId, newTags);
      } catch {
        // 失败回滚
        patchTask(taskId, { tags: oldTags });
        showToast("标签保存失败，已恢复原标签");
      }
    },
    [taskId, showToast]
  );

  const handleMarkStatus = useCallback(
    async (status: "done" | "active") => {
      const cur = getTaskRecord(taskId);
      if (!cur) return;
      const prevStatus = cur.status;
      patchTask(taskId, { status });
      try {
        await updateTaskStatusApi(taskId, status);
      } catch {
        patchTask(taskId, { status: prevStatus });
        showToast("任务状态更新失败，请重试");
      }
    },
    [taskId, showToast]
  );

  if (fetching && !task) {
    return (
      <BrandPageShell railLabel="学习计划库" railHref="/app?view=plans">
        <TaskDetailSkeleton />
      </BrandPageShell>
    );
  }

  if (!user) {
    return (
      <BrandPageShell>
        <DetailNotice
          title={t("taskDetail.needAuth", "需要登录")}
          text="登录后可查看这个任务的完整排期"
          ctaLabel={t("taskDetail.signIn", "登录")}
          onCta={() => auth.login().catch(() => {})}
        />
      </BrandPageShell>
    );
  }

  if (error || !task) {
    return (
      <BrandPageShell>
        <DetailNotice
          title={t("taskDetail.notFound", "任务未找到")}
          text={displayError(error ?? undefined, zh ? "这个任务可能已被删除或你没有查看权限。" : "这个任务可能已被删除", zh)}
        />
      </BrandPageShell>
    );
  }

  return (
    <>
      <TaskDetailScreen
        task={task}
        views={views}
        todayOffset={todayOffset}
        selectedId={selectedView?.subtask.id ?? null}
        onSelect={(id) => setSel({ taskId, id, dismissed: false })}
        onClear={() => setSel({ taskId, id: null, dismissed: true })}
        onToggle={handleToggle}
        onMarkDone={() => handleMarkStatus("done")}
        onReopen={() => handleMarkStatus("active")}
        onUpdateTags={handleUpdateTags}
      />
    </>
  );
}
