"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { AiPill } from "@/components/ui/ai-pill";
import { getNotesSnapshot, hydrateNotesStore } from "@/features/notes/store";
import { formatPlanAsMarkdown } from "@/lib/export/plan-markdown";
import type { TaskWithSubtasks } from "@/lib/api/tasks";
import { parseTaskTags } from "@/lib/task-tags";
import { BrandBackLink } from "./brand-back-link";
import { BrandPageShell } from "./brand-page-shell";
import { DetailNotice } from "./detail-notice";
import { GanttChart } from "./gantt-chart";
import { SubtaskChecklist } from "./subtask-checklist";
import { SubtaskInspector } from "./subtask-inspector";
import { TagEditor } from "./tag-editor";
import { TaskDetailHeader } from "./task-detail-header";
import { TaskProgressCard } from "./task-progress-card";
import { planRangeLabel } from "./task-dates";
import {
  countStates,
  dominantTopic,
  remainingDays,
  type SubtaskView,
} from "./subtask-view-model";

interface TaskDetailScreenProps {
  task: TaskWithSubtasks;
  /** 由 buildSubtaskViews 派生，屏二三个区块共用同一份 */
  views: SubtaskView[];
  todayOffset: number | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
  onToggle: (subtaskId: string, current: boolean) => void;
  onMarkDone: () => void;
  onReopen: () => void;
  onUpdateTags: (tags: string[]) => void;
}

/**
 * 屏二 · 任务详情（§3 屏幕二 `.detail-split`）：主列（页头 / 总体进度 / 甘特 / 清单 / 标签）
 * + 380px 详情面板 + 右下悬浮 AI pill，纯展示、所有账从 task 与 views 派生。
 * 数据侧（读取、乐观更新、鉴权兜底）留在 <TaskDetailPage>，
 * 设计侧在这里，这样同一棵树既能接真库也能被 /task/parity-probe 用固定样例实测。
 */
export function TaskDetailScreen({
  task,
  views,
  todayOffset,
  selectedId,
  onSelect,
  onClear,
  onToggle,
  onMarkDone,
  onReopen,
  onUpdateTags,
}: TaskDetailScreenProps) {
  const zh = useChinese();
  const readOnly = Boolean(task.archivedAt);
  const states = countStates(views);
  const completedCount = task.subtasks.filter((s) => s.completed).length;
  const totalCount = task.subtasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const topic = dominantTopic(views);
  const selectedView = views.find((v) => v.subtask.id === selectedId) ?? null;

  const levels = Array.from(
    new Set(
      views
        .map((v) => v.bloomLevel)
        .filter((l): l is number => typeof l === "number" && l >= 1 && l <= 6),
    ),
  );

  // §4.5 悬浮 AI pill（报真实的资源核查账）
  const resTotals = views.reduce(
    (a, v) => ({ total: a.total + v.resources.length, ok: a.ok + v.verifiedCount }),
    { total: 0, ok: 0 }
  );
  const meta = [
    `${totalCount} 个子任务`,
    planRangeLabel(task.startDate, task.totalDays, task.createdAt),
    topic ? `主题：${topic}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const handleExportMarkdown = async () => {
    hydrateNotesStore();
    const notesMap = getNotesSnapshot();
    const notesBySubtaskId: Record<string, string> = {};
    for (const [id, entry] of Object.entries(notesMap)) {
      if (entry?.text) notesBySubtaskId[id] = entry.text;
    }
    const md = formatPlanAsMarkdown(task, views, notesBySubtaskId);
    try {
      await navigator.clipboard.writeText(md);
      toast.success("已复制 Markdown 计划（含学习笔记），可直接粘贴到 Obsidian / Notion");
    } catch {
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${task.title.replace(/[\\/:*?"<>|]/g, "_")}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("已下载 Markdown 计划文件");
    }
  };

  return (
    <BrandPageShell railLabel="学习计划库" railHref="/app?view=plans">
      <BrandBackLink href="/app?view=plans">返回我的任务</BrandBackLink>

      {readOnly && (
        <Card tone="soft" size="sm" className="mb-4 gap-1 border-dashed px-4 py-3">
          <p className="text-body font-bold text-ink">
            {zh ? "归档计划 · 只读" : "Archived plan · Read only"}
          </p>
          <p className="text-body-sm text-text-2">
            {zh ? "此计划已归档，仅供查阅。恢复后可继续编辑与排期。" : "This plan is archived. Restore it to edit or reschedule."}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 pb-16 max-lg:grid-cols-1 max-lg:pb-0">
        <div className="flex min-w-0 flex-col gap-5">
          <TaskDetailHeader
            status={task.status}
            title={task.title}
            meta={meta}
            levels={levels}
            onExportMarkdown={handleExportMarkdown}
            onMarkDone={onMarkDone}
            onReopen={onReopen}
            readOnly={readOnly}
          />

          <TaskProgressCard
            completedCount={completedCount}
            states={states}
            total={totalCount}
            pct={pct}
            remainingDays={remainingDays(views, task.totalDays, todayOffset)}
          />

          <GanttChart
            subtasks={task.subtasks}
            totalDays={task.totalDays}
            startDate={task.startDate}
            animated={false}
            collapsible={false}
            defaultOpen
            selectedId={selectedId}
            onSelect={onSelect}
          />

          {totalCount === 0 ? (
            <DetailNotice
              title="还没有子任务"
              text={zh ? "回到今日路线生成带排期的子任务" : "回到今日面板让 AI 把这个目标拆成带排期的子任务"}
            />
          ) : (
            <SubtaskChecklist
              views={views}
              selectedId={selectedId}
              onSelect={onSelect}
              onToggle={onToggle}
              readOnly={readOnly}
            />
          )}

          <Card size="sm" className="p-5">
            <TagEditor
              tags={parseTaskTags(task.tags)}
              onChange={onUpdateTags}
              label="任务分类标签"
              readOnly={readOnly}
            />
          </Card>
        </div>

        <SubtaskInspector view={selectedView} onToggle={onToggle} onClear={onClear} readOnly={readOnly} />
      </div>

      {resTotals.total > 0 && (
        <AiPill
          className="static z-40 mt-4 w-full justify-center sm:fixed sm:right-6 sm:bottom-20 sm:mt-0 sm:w-auto"
          spinning={false}
          live={resTotals.ok < resTotals.total}
          label={
            resTotals.ok === resTotals.total
              ? (zh ? "已核查排期与资源" : "AI 已核查排期与资源")
              : (zh ? "建议复核未核验资源" : "AI 建议复核未核验资源")
          }
          stage={`${resTotals.ok} / ${resTotals.total}`}
        />
      )}
    </BrandPageShell>
  );
}
