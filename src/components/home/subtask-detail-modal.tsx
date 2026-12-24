"use client";

import { resourceAvailability } from "@/lib/resources/resource-availability";

import { useChinese } from "@/components/i18n/use-chinese";

import { useState } from "react";
import { CalendarClock, Play, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { startFocus } from "@/features/focus/store";
import { parseKeywords } from "@/components/task/subtask-resource-view";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { bloomOf } from "./subtask-line-model";
import { getSubtaskDateRange } from "./subtask-row";
import { openExternalUrl } from "@/lib/safe-url";

import { T } from "@/lib/design-tokens";
import { Button } from "@/components/ui/button";
import { Eyebrow, Mono } from "@/components/ui/eyebrow";
import { Modal } from "@/components/ui/modal";
import { SubtaskResourceSection } from "./subtask-resource-section";
import { SubtaskNotesBox } from "@/components/notes/subtask-notes-box";
import type { ModalResource } from "./subtask-resource-card";

interface Props {
  row: SubtaskWithTask;
  onClose: () => void;
  onToggle: () => void;
  onOpenTask: () => void;
  /** 顺延：复用列表入口的 PostponeDialog（确认 → 同一 mutation → 撤销 toast） */
  onPostpone?: () => void;
  /** 跳过：复用列表入口的 handleSkip，不标记完成、不增加完成数 */
  onSkip?: () => void;
}

export function SubtaskDetailModal({ row, onClose, onToggle, onOpenTask, onPostpone, onSkip }: Props) {
  const zh = useChinese();
  const { t } = useTranslation();
  const dateRange = getSubtaskDateRange(row);
  const { level, known } = bloomOf(row);

  let resources: ModalResource[] = [];
  if (row.resources) {
    try {
      const parsed: unknown = JSON.parse(row.resources);
      if (Array.isArray(parsed)) resources = parsed.filter(Boolean) as ModalResource[];
    } catch { /* ignore malformed resource data */ }
  }

  const keywords = parseKeywords(row.keywords);
  const verifiedCount = resources.filter((r) => resourceAvailability(r).usable).length;
  const hasVerified = verifiedCount > 0;

  // ── 学习 Prompt：搜索无结果时，供用户复制到外部 AI ──
  const [copied, setCopied] = useState(false);
  const buildLearnPrompt = (): string => {
    const bloomMap = t("subtaskDetail.prompt.bloom", { returnObjects: true }) as Record<number, string>;
    const lines: string[] = [];
    lines.push(t("subtaskDetail.prompt.intro", { task: row.taskTitle, title: row.title }));
    if (row.description) lines.push(t("subtaskDetail.prompt.description", { desc: row.description }));
    if (row.topic) lines.push(t("subtaskDetail.prompt.topic", { topic: row.topic }));
    if (row.bloomLevel && bloomMap[row.bloomLevel]) {
      lines.push(t("subtaskDetail.prompt.bloomLine", { level: bloomMap[row.bloomLevel], n: row.bloomLevel }));
    }
    if (keywords.length) lines.push(t("subtaskDetail.prompt.keywords", { list: keywords.join(t("subtaskDetail.prompt.keywordSep")) }));
    lines.push(t("subtaskDetail.prompt.instruction"));
    return lines.join("\n");
  };

  const handleCopyPrompt = async () => {
    const text = buildLearnPrompt();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 降级：用临时 textarea
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      open
      onClose={onClose}
      layer="detail"
      width={480}
      aria-label={row.title}
      title={row.title}
      eyebrow={
        <span className="flex items-center gap-1.5">
          <span
            className={
              "inline-block size-[5px] rounded-full " +
              (row.taskStatus === "done" ? "bg-success" : "bg-error")
            }
          />
          {row.taskTitle}
        </span>
      }
      bodyClassName="flex flex-col gap-3"
      footer={
        <>
          <span className="flex items-center gap-2">
            <Mono className="text-text-3">{row.durationDays} 天</Mono>
          </span>
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={onOpenTask}>
              {t("subtaskDetail.openTask")}
            </Button>
            <Button
              variant={row.completed ? "outline" : "app"}
              size="sm"
              onClick={() => {
                onToggle();
                onClose();
              }}
            >
              {row.completed ? t("subtaskDetail.markUndone") : t("subtaskDetail.markDone")}
            </Button>
          </div>
        </>
      }
    >

        {/* Attributes strip：仅保留状态与日期 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <MetaTag
            label={t("subtaskDetail.statusLabel")}
            value={row.completed ? t("subtaskDetail.statusDone") : t("subtaskDetail.statusDoing")}
            color={row.completed ? T.success : T.error}
          />
          {dateRange && <MetaTag label={t("subtaskDetail.dateLabel")} value={dateRange} />}
        </div>

        {/* Description */}
        <div
          className={
            "rounded-field border border-bd-card bg-cream-light px-3 py-3 text-body leading-relaxed " +
            (row.description ? "text-ink" : "text-text-3")
          }
        >
          {row.description || t("subtaskDetail.noDescription")}
        </div>

        {/* 学习笔记 */}
        <SubtaskNotesBox subtaskId={row.id} subtaskTitle={row.title} />

        {/* AI 学习 Prompt：搜索无验证资源时作为主要学习入口，有资源时作为补充 */}
        <div
          className={
            "rounded-field border px-3 py-3 " +
            (hasVerified
              ? "border-bd-card bg-cream-light"
              : "border-warning-soft bg-warning-soft")
          }
        >
          <Button
            variant={copied ? "default" : "app"}
            size="full"
            onClick={handleCopyPrompt}
          >
            {copied ? t("subtaskDetail.copied") : t("subtaskDetail.copyPrompt")}
          </Button>
        </div>

        {/* 快捷操作：开始专注 / 顺延 / 跳过 */}
        {!row.completed && (
          <div className="flex flex-col gap-2 border-t border-bd-card pt-3">
            <Eyebrow kind="label" className="mb-0">{zh ? "快捷操作" : "QUICK ACTIONS / 快捷操作"}</Eyebrow>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="app"
                size="sm"
                onClick={() => {
                  startFocus({
                    taskId: row.taskId,
                    subtaskId: row.id,
                    title: row.title,
                    bloomLevel: row.bloomLevel,
                  });
                  onClose();
                }}
              >
                <Play size={14} strokeWidth={2} aria-hidden="true" /> 开始专注
              </Button>
              {onPostpone && (
                <Button variant="outline" size="sm" className="rounded-field" onClick={onPostpone}>
                  <CalendarClock size={14} strokeWidth={2} aria-hidden="true" /> 顺延 1 天
                </Button>
              )}
              {onSkip && (
                <Button variant="ghost" size="sm" className="rounded-field border border-bd-check text-text-2 hover:border-ink hover:text-ink" onClick={onSkip}>
                  <SkipForward size={14} strokeWidth={2} aria-hidden="true" /> 跳过此任务
                </Button>
              )}
            </div>
          </div>
        )}

      <SubtaskResourceSection
        resources={resources}
        verifiedCount={verifiedCount}
        level={known ? level : undefined}
      />

      {/* 「开始学习」CTA —— 取第一个可访问资源 */}
      {(() => {
        const firstResource = resources.find(
          (r) => !!(r.resolved_url ?? r.url) && r.url_status !== "not_found" && r.url_status !== "dead"
        );
        const firstUrl = firstResource ? firstResource.resolved_url ?? firstResource.url : undefined;
        if (!firstUrl || row.completed) return null;
        return (
          // 浅底弹层禁用 accent 黄按钮（签字点① 方案A，2026-09-26）：主操作用 app 墨色
          <Button variant="app" size="full" onClick={() => openExternalUrl(firstUrl)}>
            {t("subtaskDetail.startLearning")}
          </Button>
        );
      })()}
    </Modal>
  );
}

function MetaTag({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, background: "var(--cream)", borderRadius: 6, padding: "4px 9px" }}>
      <span style={{ color: "var(--text-3)", fontSize: 11 }}>{label}</span>
      <span style={{ color: color ?? "var(--ink)", fontSize: 11, fontWeight: 600, fontFamily: "var(--mono)" }}>{value}</span>
    </div>
  );
}



