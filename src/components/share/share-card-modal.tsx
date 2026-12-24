"use client";

import React, { useState, useRef, useCallback } from "react";
import { toPng, toBlob } from "html-to-image";
import { Download, Copy, Check, Share2, CalendarDays, BarChart3, Link2, X } from "lucide-react";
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

const REPORT_TABS = [
  { key: "daily_report", label: "学习日报", icon: CalendarDays },
  { key: "weekly_report", label: "学习周报", icon: BarChart3 },
] as const;

export function ShareCardModal({ isOpen = true, onClose, data }: ShareCardModalProps) {
  const isCertificate = data.type === "certificate";
  const [reportPeriod, setReportPeriod] = useState<"daily_report" | "weekly_report">("weekly_report");
  const [copying, setCopying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const subtasks = data.subtasks || [];
  const completedCount = data.completedSubtasksCount ?? subtasks.filter((s) => s.completed).length;
  const totalSubtasks = data.totalSubtasksCount ?? (subtasks.length || completedCount || 1);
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

  const handleCopyLink = useCallback(async () => {
    if (!certCode || typeof window === "undefined") return;
    const url = `${window.location.origin}/certificate/${encodeURIComponent(certCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setErrorMsg("复制分享链接失败，请手动复制地址");
    }
  }, [certCode]);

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
      link.download = isCertificate
        ? `拾级_结业证书_${data.taskTitle || "自主学习"}.png`
        : reportPeriod === "daily_report"
          ? `拾级_学习日报_${todayStr.replace(/\//g, "-")}.png`
          : `拾级_学习周报_${todayStr.replace(/\//g, "-")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      setErrorMsg("下载图片失败，请重试");
    } finally {
      setDownloading(false);
    }
  }, [isCertificate, reportPeriod, data.taskTitle, todayStr]);

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      layer="milestone"
      width="min(460px, 94vw)"
      title={isCertificate ? "结业证书" : reportPeriod === "daily_report" ? "学习日报" : "学习周报"}
      icon={
        <span className="grid size-8 flex-none place-items-center rounded-icon bg-ink text-cream">
          <Share2 size={15} strokeWidth={2} aria-hidden="true" />
        </span>
      }
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-2xs text-text-3">
            {copiedLink ? "已复制分享链接" : copiedSuccess ? "已复制到剪贴板" : ""}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {isCertificate && certCode ? (
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {copiedLink ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Link2 size={14} strokeWidth={2} aria-hidden="true" />}
                {copiedLink ? "已复制分享链接" : "复制分享链接"}
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={handleCopyImage} disabled={copying}>
              {copiedSuccess ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Copy size={14} strokeWidth={2} aria-hidden="true" />}
              {copying ? "生成中…" : "复制图片"}
            </Button>
            <Button variant="app" size="sm" onClick={handleDownloadImage} disabled={downloading}>
              <Download size={14} strokeWidth={2} aria-hidden="true" />
              {downloading ? "正在导出…" : "下载高清图片"}
            </Button>
          </div>
        </div>
      }
    >
      {!isCertificate && (
        <div className="flex flex-none items-center justify-center border-b border-bd-card bg-cream-light px-4 py-2">
          <div className="inline-flex items-center gap-1 rounded-tag border border-bd-card bg-card p-0.5">
            {REPORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = reportPeriod === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setReportPeriod(tab.key)}
                  className={
                    active
                      ? "inline-flex items-center gap-1 rounded-tile bg-ink px-3 py-1 text-2xs font-bold text-cream"
                      : "inline-flex items-center gap-1 rounded-tile px-3 py-1 text-2xs font-bold text-text-2 transition-colors hover:text-ink"
                  }
                >
                  <Icon size={12} strokeWidth={2} aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto bg-cream px-3 py-4 [scrollbar-width:thin]">
        <div ref={cardRef} style={{ ...CARD_SURFACE_STYLE, width: "100%", maxWidth: 400, minHeight: "auto" }}>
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
          {isCertificate ? (
            <CertificateCardBody
              taskTitle={data.taskTitle || ""}
              code={certCode}
              completedCount={completedCount}
              totalSubtasks={totalSubtasks}
              deepWorkHours={data.deepWorkHours}
              totalDays={data.totalDays}
              subtasks={subtasks}
              todayStr={todayStr}
            />
          ) : (
            <WeeklyReportCardBody
              period={reportPeriod === "daily_report" ? "daily" : "weekly"}
              todayCount={data.stats?.todayCount ?? 0}
              weekCount={data.stats?.weekCount ?? 0}
              streakDays={data.stats?.streak ?? data.streakDays ?? 0}
              totalCompleted={data.stats?.totalCompleted ?? completedCount}
              level={data.level}
              bloomRows={bloomRows}
              recentTasks={data.recentTasks}
              todayStr={todayStr}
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
