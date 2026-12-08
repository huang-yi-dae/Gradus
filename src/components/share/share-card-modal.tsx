"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import React, { useState, useRef, useCallback } from "react";
import { toPng, toBlob } from "html-to-image";
import { Download, Copy, Check, Share2, Award, BarChart3, X } from "lucide-react";
import type { Subtask } from "@/lib/db/schema";
import type { Level } from "@/lib/growth";
import { buildCertificateCode } from "@/lib/certificate/code";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { CertificateCardBody } from "./certificate-card-body";
import { WeeklyReportCardBody, type BloomRow } from "./weekly-report-card-body";
import { CARD_SURFACE_STYLE } from "./share-card-palette";

export interface ShareData {
  type: "certificate" | "weekly_report" | "milestone" | "report";
  userName?: string;
  userAvatar?: string;
  /** 结业证书需要任务与用户 id，用来派生可反查的证书编号 */
  taskId?: string;
  userId?: string;
  taskTitle?: string;
  subtasks?: Subtask[];
  totalDays?: number;
  level?: Level;
  streakDays?: number;
  completedSubtasksCount?: number;
  totalSubtasksCount?: number;
  deepWorkHours?: number;
  recentTasks?: Array<{
    title: string;
    completedCount: number;
    totalCount: number;
  }>;
  quote?: string;
  stats?: {
    streak: number;
    todayCount: number;
    weekCount: number;
    totalCompleted: number;
    activeTaskCount: number;
    learnDays?: number;
  };
}

interface ShareCardModalProps {
  isOpen?: boolean;
  onClose: () => void;
  data: ShareData;
}

const TABS = [
  { key: "certificate", label: "结业证书", icon: Award },
  { key: "weekly_report", label: "学习周报", icon: BarChart3 },
] as const;

export function ShareCardModal({ isOpen = true, onClose, data }: ShareCardModalProps) {
  const zh = useChinese();
  const [activeTab, setActiveTab] = useState<"certificate" | "weekly_report">(
    data.type === "certificate" ? "certificate" : "weekly_report"
  );
  const [copying, setCopying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const subtasks = data.subtasks || [];
  const completedCount = data.completedSubtasksCount ?? subtasks.filter((s) => s.completed).length;
  const totalSubtasks = data.totalSubtasksCount ?? (subtasks.length || completedCount || 1);
  const bloomLevels = subtasks
    .map((s) => s.bloomLevel)
    .filter((l): l is number => typeof l === "number" && l >= 1 && l <= 6);
  const bloomMax = bloomLevels.length ? Math.max(...bloomLevels) : null;
  const bloomRows: BloomRow[] = [6, 5, 4, 3, 2, 1]
    .map((lvl) => {
      const at = subtasks.filter((s) => s.bloomLevel === lvl);
      const done = at.filter((s) => s.completed).length;
      return { lvl, total: at.length, pct: at.length ? Math.round((done / at.length) * 100) : 0 };
    })
    .filter((row) => row.total > 0);

  // 编号由任务 id 与用户 id 派生，扫证书上的编号即可反查用户、任务与任务详情。
  const certCode =
    data.taskId && data.userId ? buildCertificateCode({ taskId: data.taskId, userId: data.userId }) : null;

  const todayStr = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const handleCopyImage = useCallback(async () => {
    if (!cardRef.current) return;
    setCopying(true);
    setErrorMsg(null);
    try {
      const blob = await toBlob(cardRef.current, { pixelRatio: 2.5, cacheBust: true });
      if (!blob) throw new Error("生成图片失败");
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
        setCopiedSuccess(true);
        setTimeout(() => setCopiedSuccess(false), 3000);
      } else {
        throw new Error("浏览器不支持直接复制图片，请使用下载");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : "复制失败，请点击下载保存");
    } finally {
      setCopying(false);
    }
  }, []);

  const handleDownloadImage = useCallback(async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const link = document.createElement("a");
      link.download =
        activeTab === "certificate"
          ? `拾级_结业证书_${data.taskTitle || "自主学习"}.png`
          : `拾级_学习周报_${todayStr.replace(/\//g, "-")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      setErrorMsg("下载图片失败，请重试");
    } finally {
      setDownloading(false);
    }
  }, [activeTab, data.taskTitle, todayStr]);

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      layer="milestone"
      width="min(700px, 94vw)"
      title="成就海报 & 结业证书生成器"
      icon={
        <span className="grid size-8 flex-none place-items-center rounded-icon bg-ink text-cream">
          <Share2 size={15} aria-hidden="true" />
        </span>
      }
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <span className="text-2xs text-text-3">
            {copiedSuccess
              ? "已复制到剪贴板，去粘贴发送吧"
              : zh
                ? "复制图片后，可以粘贴到小红书、微信等应用。"
                : "复制后可直接粘贴到社交应用。"}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyImage} disabled={copying}>
              {copiedSuccess ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copying ? "生成中…" : "复制海报图片"}
            </Button>
            <Button variant="app" size="sm" onClick={handleDownloadImage} disabled={downloading}>
              <Download size={14} aria-hidden="true" />
              {downloading ? "正在导出…" : "下载高清图片"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-none items-center justify-between gap-3 border-b border-bd-card bg-cream-light px-5 py-2.5">
        <div className="inline-flex items-center gap-1 rounded-tag border border-bd-card bg-card p-0.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={
                  active
                    ? "inline-flex items-center gap-1 rounded-tile bg-ink px-2.5 py-1 text-2xs font-bold text-cream"
                    : "inline-flex items-center gap-1 rounded-tile px-2.5 py-1 text-2xs font-bold text-text-2 transition-colors hover:text-ink"
                }
              >
                <Icon size={12} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
        <span className="text-2xs text-text-3">一键生成长图 · 适配小红书 / 朋友圈</span>
      </div>

      <div className="flex min-h-0 flex-1 justify-center overflow-y-auto bg-cream px-5 py-6 [scrollbar-width:thin]">
        <div ref={cardRef} style={CARD_SURFACE_STYLE}>
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "radial-gradient(circle at 1px 1px, rgba(17,17,17,.035) 1px, transparent 0)",
              backgroundSize: "14px 14px",
              pointerEvents: "none",
            }}
          />
          {activeTab === "certificate" ? (
            <CertificateCardBody
              taskTitle={data.taskTitle || ""}
              code={certCode}
              completedCount={completedCount}
              totalSubtasks={totalSubtasks}
              deepWorkHours={data.deepWorkHours}
              bloomMax={bloomMax}
              subtasks={subtasks}
              todayStr={todayStr}
            />
          ) : (
            <WeeklyReportCardBody
              streakDays={data.stats?.streak ?? data.streakDays ?? 0}
              weekCount={data.stats?.weekCount ?? 0}
              totalCompleted={data.stats?.totalCompleted ?? completedCount}
              level={data.level}
              bloomRows={bloomRows}
              quote={data.quote}
            />
          )}
        </div>
      </div>

      {errorMsg ? (
        <div className="flex flex-none items-center gap-2 border-t border-error/20 bg-error/10 px-5 py-2 text-2xs text-error">
          <X size={12} aria-hidden="true" />
          {errorMsg}
        </div>
      ) : null}
    </Modal>
  );
}
