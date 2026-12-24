"use client";

import dynamic from "next/dynamic";
import type { NavView } from "@/components/layout/nav-items";
import type { UserStats } from "@/lib/api/user-stats";
import type { HomeFilters } from "./use-home-filters";
import type { HomeOverlays } from "./use-home-overlays";
import type { SubtaskActions } from "./use-subtask-actions";
import type { AnalysisPanel } from "./use-analysis-panel";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { TodayView } from "./today-view";
import { ViewLoadingState } from "./view-loading-state";
import { ViewStateCard } from "./view-state-card";

const CalendarView = dynamic(
  () => import("./calendar-view").then((m) => m.CalendarView),
  { loading: () => <ViewLoadingState /> },
);
const CalendarDayRoute = dynamic(
  () => import("./calendar-day-route").then((m) => m.CalendarDayRoute),
  { loading: () => <ViewLoadingState /> },
);
const AllPlansView = dynamic(
  () => import("./all-plans-view").then((m) => m.AllPlansView),
  { loading: () => <ViewLoadingState /> },
);
const AscendingStepsView = dynamic(
  () => import("./ascending-steps-view").then((m) => m.AscendingStepsView),
  { loading: () => <ViewLoadingState /> },
);
const TimelineView = dynamic(
  () => import("./timeline-view").then((m) => m.TimelineView),
  { loading: () => <ViewLoadingState /> },
);

export interface HomeMainAreaProps {
  currentView: NavView;
  rows: SubtaskWithTask[];
  calendarDate: string | null;
  showingCalendarDay: boolean;
  onCalendarDate: (date: string) => void;
  onSwitchView: (view: NavView) => void;
  fetching: boolean;
  loadError: boolean;
  onRetry: () => void;
  stats: UserStats | null;
  narrow: boolean;
  filters: HomeFilters;
  overlays: HomeOverlays;
  panel: AnalysisPanel;
  subtaskActions: SubtaskActions;
  onToggleSubtask: (taskId: string, subtaskId: string, current: boolean) => void;
  onViewPlan: (taskId: string, view: Extract<NavView, "steps" | "timeline">) => void;
  archivedTasks: import("@/lib/api/tasks").TaskWithSubtasks[];
  onArchiveTask: (taskId: string) => void;
  onRestoreTask: (taskId: string) => void;
  archiveBusyIds: Set<string>;
}

/** 首页中央工作区：今日聚焦 / 所有计划 / 拾级天梯 / 时间甘特 四视图分发。 */
export function HomeMainArea(props: HomeMainAreaProps) {
  const { currentView, filters, overlays, panel, subtaskActions } = props;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
      {/* VIEW 1: 今日聚焦 (Today) */}
      {currentView === "today" && !props.showingCalendarDay && (
        <TodayView
          fetching={props.fetching}
          loadError={props.loadError}
          onRetry={props.onRetry}
          stats={props.stats}
          metrics={filters.todayMetrics}
          narrow={props.narrow}
          todaySection={filters.todaySection}
          laterSections={filters.laterSections}
          totalRowCount={filters.displayedFlatRows.length}
          showOnlyPending={filters.showOnlyPending}
          selectedTag={filters.selectedTag}
          onToggleFilterPending={filters.handleToggleFilterPending}
          onClearTag={filters.clearTag}
          onOpen={(row) => overlays.setDetailSubtaskId(row.id)}
          onSelect={(row) => {
            overlays.setActiveSubtaskId(row.id);
            panel.setFocusedId(row.taskId);
            panel.focusTask(row.taskId);
          }}
          onToggle={(row, e) => {
            e.stopPropagation();
            props.onToggleSubtask(row.taskId, row.id, row.completed);
          }}
          onSkip={(row, e) => {
            e.stopPropagation();
            subtaskActions.handleSkip(row);
          }}
          onPostpone={(row, e) => {
            e.stopPropagation();
            subtaskActions.setPostponeTarget(row);
          }}
          activeSubtaskId={overlays.activeSubtaskId}
          focusedTaskId={panel.focusedId}
          highlightedSubtaskId={overlays.highlightedSubtaskId}
          scrollRequest={overlays.subtaskScrollRequest}
          onOpenReport={() => {
            if (props.stats) overlays.handleOpenWeeklyReport(props.stats);
          }}
        />
      )}

      {((currentView === "today" && props.showingCalendarDay && props.calendarDate) || currentView === "calendar") && (
        <div className="min-h-0 flex-1 overflow-y-auto max-lg:pb-[calc(148px+env(safe-area-inset-bottom,0px))]">
          {props.loadError ? <ViewStateCard kind="error" onRetry={props.onRetry} />
            : props.fetching ? <ViewLoadingState />
            : currentView === "today" && props.calendarDate ? (
              <CalendarDayRoute date={props.calendarDate} rows={props.rows} onOpen={(row) => overlays.setDetailSubtaskId(row.id)}
                onToday={() => props.onSwitchView("today")} onCalendar={() => props.onSwitchView("calendar")} />
            ) : (
              <CalendarView rows={props.rows} selectedDate={props.calendarDate} onSelectDate={props.onCalendarDate}
                onOpen={(row) => overlays.setDetailSubtaskId(row.id)} />
            )}
        </div>
      )}

      {/* VIEW 2: 所有计划 (All Plans) */}
      {currentView === "plans" && (
        <div
          className="max-lg:pb-[calc(148px+env(safe-area-inset-bottom,0px))]"
          style={{ flex: 1, overflowY: "auto" }}
        >
          {props.loadError ? (
            <div className="px-3 sm:px-5 pt-4">
              <ViewStateCard kind="error" onRetry={props.onRetry} />
            </div>
          ) : (
            <AllPlansView
              tasks={filters.displayedTasksList}
              fetching={props.fetching}
              selectedTag={filters.selectedTag}
              onClearTag={filters.clearTag}
              onSelectTask={overlays.setDetailTaskId}
              onViewPlan={props.onViewPlan}
              onNewPlan={() => overlays.setShowInput(true)}
              onDeleteTask={(task) =>
                subtaskActions.handleRequestDelete(task.id, task.title, task.subtasks?.length)
              }
              onRetryTask={panel.retryEmptyTask}
              archivedTasks={props.archivedTasks}
              onArchiveTask={props.onArchiveTask}
              onRestoreTask={props.onRestoreTask}
              archiveBusyIds={props.archiveBusyIds}
            />
          )}
        </div>
      )}

      {/* VIEW 3: 拾级天梯 (Ascending Steps) */}
      {currentView === "steps" && (
        <div
          className="max-lg:pb-[calc(148px+env(safe-area-inset-bottom,0px))]"
          style={{ flex: 1, overflowY: "auto" }}
        >
          {props.loadError ? (
            <div className="px-3 sm:px-5 pt-4">
              <ViewStateCard kind="error" onRetry={props.onRetry} />
            </div>
          ) : props.fetching && filters.displayedSubtaskRows.length === 0 ? (
            <div className="px-4 pt-5 sm:px-8">
              <ViewLoadingState />
            </div>
          ) : (
            <AscendingStepsView
              subtasks={filters.displayedSubtaskRows}
              onToggleSubtask={(s) => props.onToggleSubtask(s.taskId, s.id, s.completed)}
              onSelectSubtask={(s) => overlays.setDetailSubtaskId(s.id)}
            />
          )}
        </div>
      )}

      {/* VIEW 4: 时间甘特图 (Timeline) */}
      {currentView === "timeline" && (
        <div
          className="max-lg:pb-[calc(148px+env(safe-area-inset-bottom,0px))]"
          style={{ flex: 1, overflowY: "auto" }}
        >
          {props.loadError ? (
            <div className="px-3 sm:px-5 pt-4">
              <ViewStateCard kind="error" onRetry={props.onRetry} />
            </div>
          ) : props.fetching && filters.displayedSubtaskRows.length === 0 ? (
            <div className="px-4 pt-5 sm:px-8">
              <ViewLoadingState />
            </div>
          ) : (
            <TimelineView
                onOpenCalendar={() => props.onSwitchView("calendar")}
              subtasks={filters.displayedSubtaskRows}
              onSelectSubtask={(s) => overlays.setDetailSubtaskId(s.id)}
              onToggleSubtask={(s) => props.onToggleSubtask(s.taskId, s.id, s.completed)}
            />
          )}
        </div>
      )}
    </div>
  );
}
