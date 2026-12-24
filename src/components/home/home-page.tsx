"use client";

import { useState } from "react";
import { useSessionUser } from "@/lib/auth-shim";
import {
  useSubtaskRowById,
  useSubtaskRows,
  useTaskList,
  useArchivedTaskList,
} from "@/features/tasks/use-tasks";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import type { UserStats } from "@/lib/api/user-stats";
import type { NavView } from "@/components/layout/nav-items";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { TopNav } from "@/components/layout/top-nav";
import { useAnalysisPanel } from "./right-panel";
import { HomeOverlaysStack } from "./home-overlays";
import { HomeWorkspace } from "./home-workspace";
import { useToast } from "./use-toast";
import { useUserStats } from "./use-user-stats";
import { useResponsive } from "./use-responsive";
import { useSubtaskActions } from "./use-subtask-actions";
import { useHomeData } from "./use-home-data";
import { useHomeFilters } from "./use-home-filters";
import { useHomeOverlays } from "./use-home-overlays";
import { useHomeHotkeys } from "./use-home-hotkeys";
import { useHomeTaskToggle } from "./use-home-task-toggle";
import { usePlanArchive } from "./use-plan-archive";

/**
 * 首页编排层（审计 §5.4：HomeScreen 只编排，零 fetch、零业务派生）：
 * 数据 = useHomeData + tasks store；派生 = useHomeFilters；
 * 弹层 = useHomeOverlays + HomeOverlaysStack；快捷键 = useHomeHotkeys；
 * 打卡 = useHomeTaskToggle（统一 mutation）；改期/跳过/删除 = useSubtaskActions；
 * 布局 = TopNav（顶部横向导航，时间色谱共用外壳）+ HomeWorkspace（中央列 + 右栏）
 * + MobileTabBar（移动端底部 Tab）。
 */
export function HomePage({
  initialView = "today",
  commerceEnabled = false,
  initialTasks,
  initialTasksUserId = null,
  initialStats = null,
}: {
  initialView?: NavView;
  commerceEnabled?: boolean;
  initialTasks?: TaskWithSubtasks[];
  initialTasksUserId?: string | null;
  initialStats?: UserStats | null;
}) {
  const user = useSessionUser((s) => s.auth.user);
  const [calendar, setCalendar] = useState<{ date: string | null; showingDay: boolean }>({ date: null, showingDay: false });
  const [panelRevealRequest, setPanelRevealRequest] = useState(0);
  const [currentView, setCurrentView] = useState<NavView>(initialView);

  const tasksList = useTaskList();
  const archivedTasks = useArchivedTaskList();
  const subtaskRows = useSubtaskRows();

  const panel = useAnalysisPanel();
  const { showToast } = useToast();
  const subtaskActions = useSubtaskActions({
    removeEntry: panel.removeEntry,
    showToast,
  });
  const { handleArchive, archiveBusyIds } = usePlanArchive(showToast);
  const overlays = useHomeOverlays(user, tasksList, archivedTasks);
  const detailSubtask = useSubtaskRowById(overlays.detailSubtaskId);
  const detailTask = overlays.detailTask;

  const data = useHomeData({
    userId: user?.id ?? null,
    initialTasks,
    initialTasksUserId,
    entries: panel.entries,
    hydrateFromDB: panel.hydrateFromDB,
    onLoggedOut: () => {
      overlays.setDetailSubtaskId(null);
      overlays.setDetailTaskId(null);
      overlays.setCommandPaletteOpen(false);
      overlays.setShowInput(false);
      overlays.setActiveSubtaskId(null);
      overlays.setSubtaskScrollRequest(null);
      overlays.setCongrats(null);
      overlays.setMilestone(null);
      overlays.setShareData(null);
      overlays.setRitualMinimized(false);
      subtaskActions.setPostponeTarget(null);
      subtaskActions.setDeleteTarget(null);
      panel.reset();
      setCalendar({ date: null, showingDay: false });
    },
  });
  const switchView = (view: NavView) => {
    setCalendar((current) => ({ ...current, showingDay: false }));
    setCurrentView(view);
  };
  const showCalendarDay = (date: string) => {
    setCalendar({ date, showingDay: true });
    setCurrentView("today");
  };
  const filters = useHomeFilters(subtaskRows, tasksList);
  const handleViewPlan = (taskId: string, view: Extract<NavView, "steps" | "timeline">) => {
    filters.setSelectedTaskId(taskId);
    setCurrentView(view);
  };
  const handleToggleSubtask = useHomeTaskToggle({
    notify: showToast,
    patchPanel: panel.patchSubtaskCompleted,
    setCongrats: overlays.setCongrats,
    setMilestone: overlays.setMilestone,
  });

  const { isTablet } = useResponsive();
  const stats = useUserStats(initialStats, initialTasksUserId);

  useHomeHotkeys({
    overlays,
    detailSubtask,
    focusedId: panel.focusedId,
    setFocusedId: panel.setFocusedId,
    displayedFlatRows: filters.displayedFlatRows,
    subtaskRows,
    handleToggleSubtask,
  });

  return (
    <div
      data-slot="page-canvas"
      style={{
        background: "var(--background)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--sans)",
        overflow: "hidden",
      }}
    >
      <TopNav
        currentView={currentView}
        commerceEnabled={commerceEnabled}
        onSelectView={switchView}
        todayPendingCount={filters.todayPendingCount}
        totalPlansCount={tasksList.length}
        selectedTag={filters.selectedTag}
        onClearTag={filters.clearTag}
        onOpenPalette={() => overlays.setCommandPaletteOpen(true)}
        onNewPlan={() => overlays.setShowInput(true)}
        showLevelBadge={!!user && subtaskRows.length > 0}
      />

      <HomeWorkspace
        currentView={currentView}
        data={data}
        panelRevealRequest={panelRevealRequest}
        calendarDate={calendar.date}
        showingCalendarDay={calendar.showingDay}
        onCalendarDate={showCalendarDay}
        onSwitchView={switchView}
        filters={filters}
        overlays={overlays}
        panel={panel}
        subtaskActions={subtaskActions}
        stats={stats}
        rows={subtaskRows}
        narrow={isTablet}
        onToggleSubtask={handleToggleSubtask}
        onViewPlan={handleViewPlan}
        archivedTasks={archivedTasks}
        onArchiveTask={(id) => { void handleArchive(id, true); }}
        onRestoreTask={(id) => { void handleArchive(id, false); }}
        archiveBusyIds={archiveBusyIds}
      />

      <MobileTabBar
        currentView={currentView}
        onSelectView={switchView}
        todayPendingCount={filters.todayPendingCount}
        totalPlansCount={tasksList.length}
        onNewPlan={() => overlays.setShowInput(true)}
      />

      <HomeOverlaysStack
        onRevealPanel={() => setPanelRevealRequest((value) => value + 1)}
        overlays={overlays}
        subtaskActions={subtaskActions}
        panel={panel}
        detailSubtask={detailSubtask}
        detailTask={detailTask}
        subtaskRows={subtaskRows}
        onToggleSubtask={handleToggleSubtask}
        onSwitchView={switchView}
        onViewPlan={handleViewPlan}
      />
    </div>
  );
}
