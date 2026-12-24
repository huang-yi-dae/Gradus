"use client";

import Link from "next/link";
import { Check, FileDown, RotateCcw, Sparkles } from "lucide-react";
import { useChinese } from "@/components/i18n/use-chinese";
import { Badge, Tag } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChromaticTrack } from "@/components/ui/chromatic-track";
import { Mono } from "@/components/ui/eyebrow";
import { Heading } from "@/components/ui/heading";

interface TaskDetailHeaderProps {
  /** task.status：active / done / draft */
  status: string;
  title: string;
  /** 标题下的元信息：子任务数 · 起止 · 主题 */
  meta: string;
  /** 任务涵盖的认知层级（1–6），用于展示时间色谱色轨 */
  levels?: number[];
  onExportMarkdown?: () => void;
  onMarkDone: () => void;
  onReopen: () => void;
  readOnly?: boolean;
}

function statusMeta(status: string, zh: boolean): { state: "done" | "live" | "plan"; label: string } {
  if (status === "done") return { state: "done", label: zh ? "已完成" : "Done" };
  if (status === "draft") return { state: "plan", label: zh ? "待规划" : "Draft" };
  return { state: "live", label: zh ? "进行中" : "In Progress" };
}

/**
 * 屏二页头组（暖纸书卷 + 时间色谱）：
 * 状态徽章 + 六段色谱轨 + 衬线大标题（朱红句点）+ 元信息 + 底部 2px 墨线，
 * 与 /app 今日路线及计划库页头保持同一视觉语言。
 */
export function TaskDetailHeader({
  status,
  title,
  meta,
  levels,
  onExportMarkdown,
  onMarkDone,
  onReopen,
  readOnly = false,
}: TaskDetailHeaderProps) {
  const zh = useChinese();
  const done = status === "done";
  const badge = statusMeta(status, zh);

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b-2 border-ink pb-5 max-lg:flex-col max-lg:items-stretch">
      <div className="min-w-0 flex-1 max-lg:w-full">
        <div className="flex flex-wrap items-center gap-3">
          <Badge state={badge.state}>{badge.label}</Badge>
          {levels && levels.length > 0 && (
            <ChromaticTrack levels={levels} className="h-1.5 w-24 overflow-hidden rounded-chip-sm" />
          )}
        </div>
        <Heading
          level={1}
          spec="page"
          accentDot
          className="mt-2.5 min-w-0 font-chromatic text-title-lg leading-tight text-ink sm:text-display-sm"
        >
          {title}
        </Heading>
        <Mono className="mt-2 block break-words text-caption text-text-2">{meta}</Mono>
      </div>

      <div className="flex flex-none flex-wrap items-center gap-2.5 max-lg:w-full max-lg:justify-stretch">
        {onExportMarkdown && (
          <Button
            variant="outline"
            size="sm"
            onClick={onExportMarkdown}
            title="复制计划与学习笔记为 Markdown（适配 Obsidian / Notion）"
            className="rounded-field max-lg:flex-1"
          >
            <FileDown size={14} strokeWidth={2} aria-hidden="true" />
            导出 MD
          </Button>
        )}
        {readOnly ? (
          <Tag className="px-3 py-1.5 text-body-sm">
            {zh ? "已归档 · 只读" : "Archived · Read only"}
          </Tag>
        ) : (
          <>
            <Link
              href="/app"
              title={zh ? "回到今日面板重新发起规划" : "回到今日面板重新发起 AI 规划"}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "rounded-field max-lg:flex-1",
              })}
            >
              <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
              {zh ? "重新规划" : "AI 重新规划"}
            </Link>
            {done ? (
              <Button variant="app" size="sm" onClick={onReopen} className="max-lg:flex-1">
                <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
                重新开启
              </Button>
            ) : (
              <Button variant="app" size="sm" onClick={onMarkDone} className="max-lg:flex-1">
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                标记完成
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
