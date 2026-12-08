"use client";

import { useChinese } from "@/components/i18n/use-chinese";

/**
 * AI 规划面板主体（时间色谱右栏 ·「AI 沿途提醒」区）。
 *
 * 这是全站唯一的 AI 分析视图：屏一的暖底卡与右侧检查栏复用同一份组件，
 * 数据全部来自 home-page 的 useAnalysisPanel()，此处绝不二次请求。
 * 外壳（<Card tone="soft"> / 右栏 / 移动抽屉）由 <RightPanel> 负责。
 */

import { useEffect, useRef, useState } from "react";
import { AiEntryDetail } from "./ai-entry-detail";
import { AiEntryTab } from "./ai-entry-tab";
import { PlanClarification } from "./plan-clarification";
import { AiIdleHint } from "./ai-idle-hint";
import { AiPipelineSteps } from "./ai-pipeline-steps";
import type { PipelineSize } from "./ai-pipeline-node";
import { AiReviewHintRow } from "./ai-review-hint-row";
import {
  PIPELINE_STAGES,
  isRunningPhase,
  type AnalysisEntry,
} from "./use-analysis-panel";
import { deriveReviewHints } from "./ai-review-hints";
import { isDemoTaskId } from "@/features/demo/demo-task";
import { CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mono } from "@/components/ui/eyebrow";

interface Props {
  entries: AnalysisEntry[];
  focusedId: string | null;
  setFocusedId: (id: string | null) => void;
  regenAnalysis: (taskId: string, adjustment: string | Record<string, string>) => void;
  removeEntry: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string, current: boolean) => void;
  onJumpToSubtask?: (subtaskId: string) => void;
  /** 结束演示并清除示例数据 */
  onStopDemo?: () => void;
  /** 窄容器（380px 卡 / 350px 右栏 / 移动抽屉）收窄流水线节点 */
  nodeSize?: PipelineSize;
}

function headline(entry: AnalysisEntry | null, hints: number, zh: boolean): string {
  if (!entry) return zh ? "智能规划流程" : "AI 规划流水线";
  if (entry.stream.phase === "clarification") return "补充学习目标";
  if (entry.stream.phase === "error") return "分析中断";
  if (isRunningPhase(entry.stream.phase)) return zh ? "正在规划" : "AI 正在规划";
  return hints > 0 ? `修订建议 ${hints} 条` : "计划已核查通过";
}

export function AiInspector({
  entries,
  focusedId,
  setFocusedId,
  regenAnalysis,
  removeEntry,
  onToggleSubtask,
  onJumpToSubtask,
  onStopDemo,
  nodeSize = "md",
}: Props) {
  const zh = useChinese();
  const [dismissed, setDismissed] = useState<Record<string, string[]>>({});
  const [adjustment, setAdjustment] = useState("");

  const focused = entries.find((e) => e.taskId === focusedId) ?? entries[0] ?? null;
  const taskId = focused?.taskId;
  const [adjustmentTaskId, setAdjustmentTaskId] = useState(taskId);
  if (adjustmentTaskId !== taskId) {
    setAdjustmentTaskId(taskId);
    setAdjustment("");
  }
  const clarification = focused?.stream.phase === "clarification" ? focused.stream.brief?.clarification : undefined;
  const done = focused ? focused.stream.phase === "done" && !!focused.task : false;
  const isDemo = focused ? isDemoTaskId(focused.taskId) : false;
  const hints = focused && done
    ? deriveReviewHints(focused).filter((hint) => !dismissed[focused.taskId]?.includes(hint.id))
    : [];

  // 演示模式：把第一条修订建议直接写进调整框，观众不用先点「填入调整意见」，
  // 视线可以直接落到「按意见重排」。每份演示计划只自动填一次，避免用户清空后被再次写入。
  const demoAdjustment = isDemo ? hints.find((hint) => hint.adjustment)?.adjustment ?? "" : "";
  const autoFilled = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isDemo || !taskId || !demoAdjustment) return;
    if (autoFilled.current.has(taskId)) return;
    autoFilled.current.add(taskId);
    setAdjustment(demoAdjustment);
  }, [demoAdjustment, isDemo, taskId]);

  return (
    <div className="flex flex-col gap-3">
      <CardHeader className="mb-0">
        <Mono className="text-text-3">
          {focused
            ? done
              ? `${PIPELINE_STAGES.length} / ${PIPELINE_STAGES.length} 阶段`
              : clarification ? "待回答" : focused.stream.phase === "error" ? "需要处理" : focused.stream.phase === "idle" ? "待启动" : "分析中"
            : "待启动"}
        </Mono>
      </CardHeader>

      <h3 className="mb-1 font-chromatic text-title-sm leading-snug font-bold text-ink">
        {headline(focused, hints.length, zh)}
      </h3>

      {entries.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {entries.map((e) => (
            <AiEntryTab
              key={e.taskId}
              label={e.taskTitle}
              active={focused?.taskId === e.taskId}
              onClick={() => setFocusedId(e.taskId)}
            />
          ))}
        </div>
      )}

      {focused && clarification ? (
        <PlanClarification key={JSON.stringify([focused.taskId, clarification.questions])}
          questions={clarification.questions} initialAnswers={clarification.answers}
          onSubmit={(answers) => regenAnalysis(focused.taskId, answers)} />
      ) : focused && <AiPipelineSteps stream={focused.stream} size={nodeSize} />}

      {focused?.stream.errorMsg && (
        <div className="flex flex-col items-start gap-2">
          <p className="font-mono text-body leading-[20px] text-error">
            {focused.stream.errorMsg}
          </p>
          {focused.stream.retryable !== false && <Button
            variant="default"
            size="xs"
            onClick={() => regenAnalysis(focused.taskId, "")}
          >
            重新尝试
          </Button>}
        </div>
      )}

      {focused && hints.length > 0 && (
        <ul className="flex flex-col">
          {hints.map((h) => (
            <AiReviewHintRow
              key={h.id}
              hint={h}
              hideActions={isDemo}
              onJumpToSubtask={onJumpToSubtask}
              onFill={(text) => setAdjustment(text)}
              onDismiss={() => setDismissed((current) => ({
                ...current,
                [focused.taskId]: [...(current[focused.taskId] ?? []), h.id],
              }))}
            />
          ))}
        </ul>
      )}

      {done && focused && (
        <AiEntryDetail
          key={focused.taskId}
          entry={focused}
          adjustment={adjustment}
          onAdjustmentChange={setAdjustment}
          onRegen={(id, text) => { setAdjustment(""); regenAnalysis(id, text); }}
          onRemove={removeEntry}
          onToggleSubtask={onToggleSubtask}
          onJumpToSubtask={onJumpToSubtask}
          demo={isDemo}
          onStopDemo={onStopDemo}
        />
      )}

      {!focused && <AiIdleHint />}
    </div>
  );
}
