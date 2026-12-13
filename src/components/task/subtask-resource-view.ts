import { openExternalUrl } from "@/lib/safe-url";
import { resourceAvailability } from "@/lib/resources/resource-availability";
import type { ResourceValidation } from "@/lib/resource-validator";

/**
 * 子任务资源视图 —— 解析 subtasks.resources（JSON: TrustableResource[]）。
 * 拾级两阶段检索会把资源分成两档：
 *   verified    代码经 Tavily 白名单检索到的真实 URL
 *   search_only 仅给出搜索词，用户点击时跳转搜索引擎自选
 */

export interface ResourceView {
  title: string;
  /** 来源：平台名 / 域名 / 作者 */
  source: string;
  verified: boolean;
  url: string | null;
  searchQuery: string | null;
  /** 域名权威分 0–10（三维校验字段，可能缺失） */
  authority: number | null;
  /** 校验后确认不可访问 */
  dead: boolean;
  /** 内容是否还学得了（FB-05）：链接活着但课已结课的情况 */
  contentStatus: "available" | "ended" | "closed" | "unknown";
  statusLabel: string;
  course: boolean;
  /** 命中「已结束 / 已关闭」的原文片段 */
  statusEvidence: string | null;
  lastCheckedAt?: string | null;
  clickable: boolean;
  kind: string;
}

interface RawResource extends Partial<ResourceValidation> {
  title?: string;
  type?: string;
  url?: string;
  resolved_url?: string;
  searchQuery?: string;
  platform?: string;
  author?: string;
  last_checked_at?: string;
}

function hostOf(url: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function toResource(r: RawResource): ResourceView {
  const { url, usable: verified, dead, open, ended, course, label } = resourceAvailability(r);
  const searchQuery = r.searchQuery || null;
  const contentStatus = open ? "available" : ended && r.content_status ? r.content_status : "unknown";
  return {
    title: r.title || url || searchQuery || "未命名资源",
    source: r.platform || hostOf(url) || r.author || "未知来源",
    verified,
    url,
    searchQuery,
    authority: typeof r.authority_score === "number" ? r.authority_score : null,
    dead,
    contentStatus,
    course,
    statusLabel: label,
    statusEvidence: dead || ended ? r.status_evidence ?? null : null,
    lastCheckedAt: r.last_checked_at && Number.isFinite(Date.parse(r.last_checked_at)) ? r.last_checked_at : null,
    clickable: verified || (!r.url && !!searchQuery),
    kind: r.type || "link",
  };
}

export function parseResources(raw: string | null | undefined): ResourceView[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r) => toResource((r ?? {}) as RawResource));
  } catch {
    return [];
  }
}

export function parseKeywords(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === "string") : [];
  } catch {
    return [];
  }
}

/** 打开资源：verified 走真实 URL，search_only 跳转搜索引擎。 */
export function openResource(r: ResourceView): void {
  if (!r.clickable) return;
  if (r.url) openExternalUrl(r.url);
  else if (r.searchQuery) {
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(r.searchQuery)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }
}
