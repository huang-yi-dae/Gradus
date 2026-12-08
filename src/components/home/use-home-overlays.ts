"use client";

import { useCallback, useRef, useState } from "react";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import type { CongratsData } from "./congrats-modal";
import type { ShareData } from "@/components/share/share-card-modal";
import type { Level } from "@/lib/growth";
import { planTotalHours } from "@/lib/workload";

interface OverlayUser {
  id?: string | null;
  name?: string | null;
  avatarUrl?: string | null;
}

export interface SubtaskScrollRequest {
  id: string;
  align: "auto" | "center";
}

/**
 * 首页弹层与瞬态 UI 状态（审计 §5.4：弹窗入 use-overlays）。
 * 只持展示态与分享卡构造，不碰数据 store。
 */
export function useHomeOverlays(
  user: OverlayUser | null | undefined,
  tasksList: TaskWithSubtasks[],
  archivedTasks: TaskWithSubtasks[] = [],
) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [showInput, setShowInputState] = useState(false);
  const [inputPreset, setInputPreset] = useState<{ goal: string; demo: boolean } | null>(null);
  const setShowInput = useCallback((open: boolean) => {
    setShowInputState(open);
    if (!open) setInputPreset(null);
  }, []);
  const [detailSubtaskId, setDetailSubtaskId] = useState<string | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [activeSubtaskId, setActiveSubtaskId] = useState<string | null>(null);
  const [congrats, setCongrats] = useState<CongratsData | null>(null);
  const [milestone, setMilestone] = useState<Level | null>(null);
  const [shareData, setShareData] = useState<ShareData | null>(null);
  const [ritualMinimized, setRitualMinimized] = useState(false);
  const [highlightedSubtaskId, setHighlightedSubtaskId] = useState<string | null>(null);
  const [subtaskScrollRequest, setSubtaskScrollRequest] = useState<SubtaskScrollRequest | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailTask = [...tasksList, ...archivedTasks].find((task) => task.id === detailTaskId) ?? null;

  /** 点击子任务 → 跳到对应日期卡片并高亮 3s（#subtask-card-{id}） */
  const handleJumpToSubtask = useCallback((subtaskId: string) => {
    setHighlightedSubtaskId(subtaskId);
    setSubtaskScrollRequest({ id: subtaskId, align: "center" });
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightedSubtaskId(null), 3000);
  }, []);

  const handleOpenWeeklyReport = useCallback(
    (stats: {
      streak: number;
      todayCount: number;
      weekCount: number;
      totalCompleted: number;
      activeTaskCount: number;
    }) => {
      // 缺失工时沿用计划汇总的显式估算，避免分享卡静默少算。
      const allSubs = tasksList.flatMap((tk) => tk.subtasks ?? []);
      const realHours = planTotalHours(allSubs);
      setShareData({
        type: "report",
        userName: user?.name || "自主学习者",
        userAvatar: user?.avatarUrl ?? undefined,
        stats,
        subtasks: allSubs,
        streakDays: stats.streak || 0,
        completedSubtasksCount: stats.todayCount || 0,
        totalSubtasksCount: stats.totalCompleted || 0,
        deepWorkHours: realHours > 0 ? realHours : undefined,
        recentTasks: tasksList.slice(0, 3).map((t) => ({
          title: t.title,
          completedCount: t.subtasks.filter((s) => s.completed).length,
          totalCount: t.subtasks.length,
        })),
        quote: "日拱一卒，不期速成；循级而上，登高自博。",
      });
    },
    [user, tasksList]
  );

  const handleGenerateCertificate = useCallback(
    (data: CongratsData) => {
      const realHours = planTotalHours(data.subtasks);
      setShareData({
        type: "certificate",
        userName: user?.name || "自主学习者",
        userAvatar: user?.avatarUrl ?? undefined,
        taskId: data.taskId,
        userId: user?.id ?? undefined,
        taskTitle: data.taskTitle,
        subtasks: data.subtasks,
        totalDays: data.subtasks.reduce((sum, s) => sum + s.durationDays, 0),
        completedSubtasksCount: data.subtasks.length,
        totalSubtasksCount: data.subtasks.length,
        deepWorkHours: realHours > 0 ? realHours : undefined,
        quote: "已圆满完成全部进阶阶梯，认知能力迈入全新境界！",
      });
    },
    [user]
  );

  return {
    commandPaletteOpen,
    setCommandPaletteOpen,
    showInput,
    setShowInput,
    inputPreset,
    setInputPreset,
    detailSubtaskId,
    setDetailSubtaskId,
    detailTaskId,
    detailTask,
    setDetailTaskId,
    activeSubtaskId,
    setActiveSubtaskId,
    congrats,
    setCongrats,
    milestone,
    setMilestone,
    shareData,
    setShareData,
    ritualMinimized,
    setRitualMinimized,
    highlightedSubtaskId,
    handleJumpToSubtask,
    subtaskScrollRequest,
    setSubtaskScrollRequest,
    handleOpenWeeklyReport,
    handleGenerateCertificate,
  };
}

export type HomeOverlays = ReturnType<typeof useHomeOverlays>;
