"use client";

import { Check, Play } from "lucide-react";
import { useChinese } from "@/components/i18n/use-chinese";
import { startFocus } from "@/features/focus/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChromaticTag } from "@/components/ui/chromatic-tag";
import { Eyebrow } from "@/components/ui/eyebrow";
import { bloomChromatic } from "@/lib/design-tokens";
import { SubtaskActionList } from "./subtask-action-list";
import { SubtaskMetaGrid } from "./subtask-meta-grid";
import { SubtaskResourceRow } from "./subtask-resource-row";
import { SubtaskNotesBox } from "@/components/notes/subtask-notes-box";
import type { SubtaskState, SubtaskView } from "./subtask-view-model";

interface SubtaskInspectorProps {
  view: SubtaskView | null;
  /** 第二参数为该子任务当前的 completed 值，由页面层取反后乐观提交 */
  onToggle: (id: string, current: boolean) => void;
  onClear: () => void;
  readOnly?: boolean;
}

const STATE_LABEL: Record<SubtaskState, string> = {
  done: "已完成",
  live: "进行中",
  plan: "计划中",
};

/**
 * 屏二右侧 380px 子任务详情面板（吸顶）。
 * 顶部以当前子任务的认知层级色条锚定主题，内容依次为状态与层级 → 衬线标题 →
 * 2×2 元信息 → 说明 → 学习资源 → 行动项 → 操作栏。
 */
export function SubtaskInspector({ view, onToggle, onClear, readOnly = false }: SubtaskInspectorProps) {
  const zh = useChinese();
  if (!view) {
    return (
      <aside className="lg:sticky lg:top-24">
        <Card size="sm" className="gap-2 p-5" aria-label="子任务详情">
          <h3 className="font-chromatic text-title-sm font-bold text-ink">子任务详情</h3>
          <p className="text-body leading-relaxed text-text-2">
            从左侧清单点击任意一行，这里会显示它的排期、认知层级、学习资源与行动项。
          </p>
        </Card>
      </aside>
    );
  }

  const { subtask } = view;
  const level = Math.min(6, Math.max(1, view.bloomLevel ?? 1));

  return (
    <aside className="lg:sticky lg:top-24">
      <Card size="sm" className="gap-0 overflow-hidden p-0" aria-label="子任务详情">
        <div
          className="h-1.5 w-full"
          style={{ background: bloomChromatic(level) }}
          aria-hidden="true"
        />

        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge state={view.state}>{STATE_LABEL[view.state]}</Badge>
            <ChromaticTag level={level} />
          </div>

          <h3 className="mt-3 mb-4 font-chromatic text-title leading-snug font-black text-ink">
            {subtask.title}
          </h3>

          <SubtaskMetaGrid view={view} />

          {subtask.description && (
            <p className="mt-4 rounded-field border border-bd-card bg-cream-light p-3 text-body leading-relaxed text-text-2">
              {subtask.description}
            </p>
          )}

          {view.resources.length > 0 && (
            <div className="mt-5">
              <Eyebrow kind="label" className="mb-2">
                学习资源 · {view.resources.length}
                {view.verifiedCount > 0
                  ? `（已校验 ${view.verifiedCount}）`
                  : "（未配检索密钥，点击跳转搜索）"}
              </Eyebrow>
              {view.resources.map((r, i) => (
                <SubtaskResourceRow key={`${subtask.id}-res-${i}`} res={r} />
              ))}
            </div>
          )}

          {view.actions.length > 0 && (
            <div className="mt-5">
              <Eyebrow kind="label" className="mb-2">
                行动项 · {view.actions.length}
              </Eyebrow>
              <SubtaskActionList items={view.actions} />
            </div>
          )}

          <div className="mt-5">
            <SubtaskNotesBox subtaskId={subtask.id} subtaskTitle={subtask.title} readOnly={readOnly} />
          </div>

          {readOnly ? (
            <p className="mt-5 border-t border-bd-card pt-4 text-body-sm text-text-2">
              {zh ? "归档计划仅供查看，恢复后可编辑。" : "Archived plans are read-only. Restore this plan to edit it."}
            </p>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-bd-card pt-4">
              {!subtask.completed && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-field"
                  onClick={() =>
                    startFocus({
                      taskId: subtask.taskId,
                      subtaskId: subtask.id,
                      title: subtask.title,
                      bloomLevel: view.bloomLevel,
                    })
                  }
                >
                  <Play size={14} strokeWidth={2} aria-hidden="true" />
                  专注
                </Button>
              )}
              <Button
                variant="app"
                size="sm"
                className="flex-1"
                onClick={() => onToggle(subtask.id, subtask.completed)}
              >
                {subtask.completed ? (
                  <>
                    <Check size={14} strokeWidth={2} aria-hidden="true" />
                    撤销完成
                  </>
                ) : (
                  "完成此项"
                )}
              </Button>
              <Button variant="outline" size="sm" className="rounded-field px-4" onClick={onClear}>
                稍后
              </Button>
            </div>
          )}
        </div>
      </Card>
    </aside>
  );
}
