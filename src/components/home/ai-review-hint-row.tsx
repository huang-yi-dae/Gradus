"use client";

/**
 * 单条 AI 修订建议行（时间色谱右栏 ·「AI 沿途提醒」的 `.note`，原 app.css
 * `.sug` / `.sug__t` / `.sug__b` / `.sug__act`）。
 * 建议本身由 ai-review-hints.ts 从真实计划数据推导，这里只负责呈现与三个动作。
 */

import { Crosshair, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AiReviewHint } from "./ai-review-hints";

interface Props {
  hint: AiReviewHint;
  onJumpToSubtask?: (id: string) => void;
  onFill: (text: string) => void;
  onDismiss: () => void;
  /** 演示模式下建议已自动写进调整框，不再给重复的动作按钮 */
  hideActions?: boolean;
}

export function AiReviewHintRow({ hint, onJumpToSubtask, onFill, onDismiss, hideActions = false }: Props) {
  const canJump = !!hint.subtaskId && !!onJumpToSubtask;
  return (
    <li className="border-t border-bd-card py-2.5 first:border-t-0 first:pt-0">
      <p className="text-body-lg font-bold text-ink">{hint.title}</p>
      <p className="mt-1 text-body leading-[20px] text-text-2">{hint.body}</p>
      {!hideActions && (
        <div className="mt-2.5 flex gap-2">
          {canJump && (
            <Button variant="default" size="xs" onClick={() => onJumpToSubtask?.(hint.subtaskId!)}>
              <Crosshair size={12} /> 定位子任务
            </Button>
          )}
          {hint.adjustment && (
            <Button variant={canJump ? "outline" : "default"} size="xs" onClick={() => onFill(hint.adjustment!)}>
              <NotebookPen size={12} /> 填入调整意见
            </Button>
          )}
          <Button variant="outline" size="xs" onClick={onDismiss}>
            忽略
          </Button>
        </div>
      )}
    </li>
  );
}
