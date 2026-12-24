"use client";

import { resourceAvailability } from "@/lib/resources/resource-availability";

import { useChinese } from "@/components/i18n/use-chinese";

import { useState } from "react";
import { CalendarClock, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { parseKeywords } from "@/components/task/subtask-resource-view";
import type { SubtaskWithTask } from "@/lib/api/tasks";
import { bloomOf } from "./subtask-line-model";
import { getSubtaskDateRange } from "./subtask-row";
import { openExternalUrl } from "@/lib/safe-url";

import { T } from "@/lib/design-tokens";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/badge";
import { ChromaticTag } from "@/components/ui/chromatic-tag";
import { Eyebrow, Mono } from "@/components/ui/eyebrow";
import { Modal } from "@/components/ui/modal";
import { SubtaskResourceSection } from "./subtask-resource-section";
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
  const bloomTag = known ? <ChromaticTag level={level} /> : <Tag>层级未标注</Tag>;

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
      title={
        <span className={row.completed ? "text-text-3 line-through" : undefined}>
          {row.title}
        </span>
      }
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
            {bloomTag}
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

        {/* Attributes strip：状态→主题→工期→日期→紧急度→重要性；层级与关键词为次要信息，字号小一档 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <MetaTag label={t("subtaskDetail.statusLabel")} value={row.completed ? t("subtaskDetail.statusDone") : t("subtaskDetail.statusDoing")} color={row.completed ? T.success : T.error} />
          {row.topic && <AttrPill icon="类" label={t("subtaskDetail.topic", { topic: row.topic })} color="var(--ink)" />}
          <MetaTag label={t("subtaskDetail.durationLabel")} value={t("subtaskDetail.durationValue", { count: row.durationDays })} />
          {dateRange && <MetaTag label={t("subtaskDetail.dateLabel")} value={dateRange} />}
          {row.urgency && <AttrPill icon="急" label={t("subtaskDetail.urgency", { value: row.urgency })} color="var(--warning)" />}
          {row.importance && <AttrPill icon="要" label={t("subtaskDetail.importance", { value: row.importance })} color="var(--text-2)" />}
          {known ? <ChromaticTag level={level} className="text-2xs" /> : <Tag className="text-2xs">层级未标注</Tag>}
          {keywords.slice(0, 3).map((k, i) => <AttrPill key={i} icon="词" label={k} color="var(--text-3)" small />)}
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

        {/* 快捷操作：顺延 / 跳过 —— 与列表入口共用同一 mutation、确认弹窗和撤销 */}
        {!row.completed && (onPostpone || onSkip) && (
          <div className="flex flex-col gap-2 border-t border-bd-card pt-3">
            <Eyebrow kind="label" className="mb-0">{zh ? "快捷操作" : "QUICK ACTIONS / 快捷操作"}</Eyebrow>
            <div className="flex flex-wrap gap-2">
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

        {/* AI 学习 Prompt：搜索无验证资源时作为主要学习入口，有资源时作为补充 */}
        <div
          className={
            "rounded-field border px-3 py-3 " +
            (hasVerified
              ? "border-bd-card bg-cream-light"
              : "border-warning-soft bg-warning-soft")
          }
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-chip-sm bg-error-soft px-1.5 py-0.5 font-mono text-micro font-bold tracking-[.06em] text-error">
              {zh ? "智能" : "AI"}
            </span>
            <span className="text-body-sm font-bold text-ink">
              {hasVerified ? t("subtaskDetail.aiTitleWithRes") : t("subtaskDetail.aiTitleNoRes")}
            </span>
          </div>
          <Button
            variant={copied ? "default" : "app"}
            size="full"
            className="mt-1"
            onClick={handleCopyPrompt}
          >
            {copied ? t("subtaskDetail.copied") : t("subtaskDetail.copyPrompt")}
          </Button>
        </div>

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

// 属性小标签：组合 ui Tag（中性底）+ Bloom/语义色文字（签字点③ 2026-09-26，
// 替代原 color-mix 手写内联标签；薄封装白名单见 rules.md R2）
function AttrPill({ icon, label, color, small }: { icon: string; label: string; color: string; small?: boolean }) {
  return (
    <Tag className={small ? "gap-1 px-1.5 py-px text-2xs" : "gap-1 px-2 py-0.5"}>
      <span style={{ color }} aria-hidden>{icon}</span>
      <span>{label}</span>
    </Tag>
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



