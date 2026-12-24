"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { SubtaskWithTask, TaskWithSubtasks } from "@/lib/api/tasks";
import { isDemoTaskId } from "@/features/demo/demo-task";
import type { NavView } from "@/components/layout/nav-items";
import type { HomeOverlays } from "./use-home-overlays";
import type { SubtaskActions } from "./use-subtask-actions";
import { isRunningPhase, type AnalysisPanel } from "./use-analysis-panel";
import { NewTaskInput } from "./new-task-input";
import { AiGenerationRitualModal } from "@/components/task/ai-generation-ritual-modal";

const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });
const SubtaskDetailModal = dynamic(() => import("./subtask-detail-modal").then((m) => m.SubtaskDetailModal), { ssr: false });
const CongratulationsModal = dynamic(() => import("./congrats-modal").then((m) => m.CongratulationsModal), { ssr: false });
const ShareCardModal = dynamic(() => import("@/components/share/share-card-modal").then((m) => m.ShareCardModal), { ssr: false });
const MilestoneUnlockModal = dynamic(() => import("./milestone-unlock-modal").then((m) => m.MilestoneUnlockModal), { ssr: false });
const PostponeDialog = dynamic(() => import("./postpone-dialog").then((m) => m.PostponeDialog), { ssr: false });
const DeletePlanModal = dynamic(() => import("./delete-plan-modal").then((m) => m.DeletePlanModal), { ssr: false });
const OnboardingTour = dynamic(() => import("./onboarding-tour").then((m) => m.OnboardingTour), { ssr: false });
const DemoTour = dynamic(() => import("./demo-tour").then((m) => m.DemoTour), { ssr: false });
const PlanDetailModal = dynamic(() => import("./plan-detail-modal").then((m) => m.PlanDetailModal), { ssr: false });

export interface HomeOverlaysProps {
  overlays: HomeOverlays;
  onRevealPanel: () => void;
  subtaskActions: SubtaskActions;
  panel: AnalysisPanel;
  detailSubtask: SubtaskWithTask | null | undefined;
  detailTask: TaskWithSubtasks | null;
  subtaskRows: SubtaskWithTask[];
  onToggleSubtask: (taskId: string, subtaskId: string, current: boolean) => void;
  onSwitchView: (view: NavView) => void;
  onViewPlan: (taskId: string, view: Extract<NavView, "steps" | "timeline">) => void;
}

/** 首页弹窗与控制台模块栈（全部走 ui/modal 阶梯，见各弹层组件）。 */
export function HomeOverlaysStack(props: HomeOverlaysProps) {
  const router = useRouter();
  const { overlays, subtaskActions, panel, detailSubtask } = props;

  // 打开任务/子任务弹层时提前预取 /task/[id] 路由，点击「进入完整详情」时零延迟切换
  const prefetchTaskId = detailSubtask?.taskId ?? props.detailTask?.id ?? null;
  useEffect(() => {
    if (prefetchTaskId) {
      router.prefetch(`/task/${prefetchTaskId}`);
    }
  }, [prefetchTaskId, router]);  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    showInput,
    setShowInput,
    inputPreset,
    setInputPreset,
    setDetailSubtaskId,
    congrats,
    setCongrats,
    milestone,
    setMilestone,
    shareData,
    setShareData,
    ritualMinimized,
    setRitualMinimized,
    handleGenerateCertificate,
  } = overlays;
  const {
    postponeTarget,
    setPostponeTarget,
    deleteTarget,
    setDeleteTarget,
    isDeletingTask,
    confirmPostpone,
    handleSkip,
    handleConfirmDelete,
  } = subtaskActions;

  const runNewGoal = (goal: string, tags: string[] = [], demo = false) => {
    setRitualMinimized(false);
    if (demo) {
      panel.startDemo();
      return;
    }
    panel.startAnalysis(goal, tags);
  };

  // 演示收尾引导：演示计划生成后自动接手，引导走完「重排 → 看详情 → 结束」
  const demoEntry = panel.entries.find((entry) => isDemoTaskId(entry.taskId));

  return (
    <>
      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          subtasks={props.subtaskRows}
          onSelectSubtask={(s) => setDetailSubtaskId(s.id)}
          onNewPlan={() => setShowInput(true)}
          onSwitchView={props.onSwitchView}
        />
      )}

      {showInput && (
        <NewTaskInput
          onClose={() => setShowInput(false)}
          onSubmit={runNewGoal}
          initialGoal={inputPreset?.goal}
          demo={inputPreset?.demo}
        />
      )}

      {detailSubtask && (
        <SubtaskDetailModal
          row={detailSubtask}
          onClose={() => setDetailSubtaskId(null)}
          onToggle={() =>
            props.onToggleSubtask(
              detailSubtask.taskId,
              detailSubtask.id,
              detailSubtask.completed
            )
          }
          onOpenTask={() => {
            router.push(`/task/${detailSubtask.taskId}`);
            setDetailSubtaskId(null);
          }}
          onPostpone={() => {
            // 关掉详情再开确认弹窗，避免 detail(200) 与 confirm(300) 叠在同一位置
            setPostponeTarget(detailSubtask);
            setDetailSubtaskId(null);
          }}
          onSkip={() => {
            setDetailSubtaskId(null);
            void handleSkip(detailSubtask);
          }}
        />
      )}

      {props.detailTask && (
        <PlanDetailModal
          task={props.detailTask}
          onClose={() => overlays.setDetailTaskId(null)}
          onFocusAI={() => {
            const taskId = props.detailTask?.id;
            if (taskId) {
              panel.setFocusedId(taskId);
              panel.focusTask(taskId);
              props.onRevealPanel();
            }
            overlays.setDetailTaskId(null);
          }}
          onOpenDetail={() => {
            router.push(`/task/${props.detailTask?.id}`);
            overlays.setDetailTaskId(null);
          }}
          onViewPlan={(view) => {
            const taskId = props.detailTask?.id;
            if (taskId) props.onViewPlan(taskId, view);
            overlays.setDetailTaskId(null);
          }}
        />
      )}

      {congrats && (
        <CongratulationsModal
          data={congrats}
          brief={panel.entries.find((entry) => entry.taskId === congrats.taskId)?.task?.planningBrief}
          onClose={() => setCongrats(null)}
          onLearnMore={(taskId) => {
            panel.setFocusedId(taskId);
            panel.focusTask(taskId);
            props.onRevealPanel();
            setCongrats(null);
          }}
          onGenerateCertificate={handleGenerateCertificate}
        />
      )}

      {/* 🏆 学习周报与结业证书分享卡弹窗 */}
      {shareData && (
        <ShareCardModal data={shareData} onClose={() => setShareData(null)} />
      )}

      {/* 🚀 AI 生成多阶段深度仪式感与流式进度弹窗 */}
      {(() => {
        const activeEntry = panel.entries.find((entry) => isRunningPhase(entry.stream.phase));
        // task 在新建分析期间是 null，不能用它作为隐藏条件；点后台运行或 X 应立即收起弹层。
        if (!activeEntry || ritualMinimized) return null;
        return (
          <AiGenerationRitualModal
            isOpen={true}
            goal={activeEntry.taskTitle || activeEntry.rawInput || "学习任务深度规划"}
            phase={activeEntry.stream.phase}
            failedFrom={activeEntry.stream.failedFrom}
            demo={isDemoTaskId(activeEntry.taskId)}
            onMinimize={() => setRitualMinimized(true)}
            onClose={() => setRitualMinimized(true)}
          />
        );
      })()}

      {milestone && (
        <MilestoneUnlockModal level={milestone} onClose={() => setMilestone(null)} />
      )}

      {postponeTarget && (
        <PostponeDialog
          row={postponeTarget}
          onCancel={() => setPostponeTarget(null)}
          onConfirm={confirmPostpone}
        />
      )}

      {/* 🗑 统一删除计划安全二次确认弹窗 (Delete Plan Confirmation Modal) */}
      {deleteTarget && (
        <DeletePlanModal
          isOpen
          taskTitle={deleteTarget.title}
          subtaskCount={deleteTarget.subtaskCount}
          isDeleting={isDeletingTask}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* 🧭 新用户 1-2-3 步气泡高亮引导 (Step-by-step Onboarding Tour) */}
      <OnboardingTour
        onOpenNewTaskModal={(goal, demo) => {
          setInputPreset(goal ? { goal, demo: Boolean(demo) } : null);
          setShowInput(true);
        }}
      />

      {/* 🎬 演示收尾引导：按意见重排 → 看任务详情 → 结束演示 */}
      {demoEntry && (
        <DemoTour
          active
          phase={demoEntry.stream.phase}
          detailOpen={Boolean(detailSubtask)}
          onFinish={panel.stopDemo}
        />
      )}
    </>
  );
}
