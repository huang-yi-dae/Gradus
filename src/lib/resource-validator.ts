/**
 * resource-validator.ts
 *
 * 不依赖任何搜索 API 的三维资源可信度增强：
 *
 *   ① URL 存活验证  — GET 请求，判断 200/301→/403/404/timeout
 *                      （FB-05 起改用 GET：只有拿到正文才能判断内容是否还学得了）
 *   ② 域名权威分    — 静态权重表，官方文档 10 分 / 社区 7 分 / 博客 4 分
 *   ③ 内容新鲜度    — Last-Modified 响应头，< 6 月 HIGH / < 3 年 MEDIUM / 更旧 LOW
 *   ④ 内容可学性    — 平台名单 + 通用文案兜底，识别「课已结 / 资源已下架」（FB-05）
 *
 * 设计原则：
 *   - 全部并行执行（Promise.allSettled），单条超时不影响整体
 *   - 对 search_only 资源（无 URL）跳过验证，保持原样
 *   - 所有结果都是附加字段，不修改 trust_level（保持向后兼容）
 *   - 普通链接超时 2.5 秒，精选课程 8 秒
 */

import type { TrustableResource } from "./tavily";
import { catalogEntry, hasStudyMaterial } from "./resources/course-catalog";
import { isSafePublicUrl, safeFetch } from "./ssrf-guard";
import {
  detectEnrollmentStatus,
  isCoursePage,
  RESOURCE_VERIFICATION_VERSION,
  stripHtml,
  type EnrollmentCheck,
  type EnrollmentStatus,
} from "./resource-enrollment";

// ─── 类型扩展 ─────────────────────────────────────────────────────────────

export type UrlStatus =
  | "ok"              // 200 可直接访问
  | "redirect"        // 301/302 重定向（最终可达）
  | "login_required"  // 403 或 302→login / 200 含登录特征
  | "not_found"       // 404
  | "dead"            // 5xx 或网络错误
  | "timeout"         // 超时无响应
  | "unchecked";      // 未检测（search_only 资源）

export type FreshnessLevel = "high" | "medium" | "low" | "unknown";

export interface ResourceValidation {
  url_status: UrlStatus;
  /** 最终 URL（跟踪重定向后）*/
  resolved_url?: string;
  /** HTTP 状态码 */
  http_status?: number;
  /** 域名权威分 0–10 */
  authority_score: number;
  /** 域名权威标签 */
  authority_label: "official" | "community" | "platform" | "blog" | "unknown";
  /** 内容新鲜度 */
  freshness: FreshnessLevel;
  /** Last-Modified 日期字符串（原始值） */
  last_modified?: string;
  /** 验证耗时（ms） */
  checked_at: number;
  verification_version?: number;
  last_checked_at?: string;
  study_material?: boolean;
  /** 内容是否还学得了（FB-05）：链接活着 ≠ 内容可学 */
  content_status?: EnrollmentStatus;
  /** 命中「已结束 / 已关闭」的原文片段，给用户看原因 */
  status_evidence?: string;
}

export type ValidatedResource = TrustableResource & Partial<ResourceValidation>;

// ─── 域名权威分数据库 ─────────────────────────────────────────────────────

/**
 * 静态域名权威分表
 *
 * 评分维度说明：
 *   - 10: 一级官方文档/学术机构（无广告，内容由核心团队维护，引用可信度最高）
 *   - 8-9: 知名平台官方内容或权威社区（Google/Microsoft 官方，MDN 等）
 *   - 6-7: 主流学习平台（内容经过审核但有商业成分）
 *   - 4-5: 技术博客/社区问答（质量不一，需结合内容判断）
 *   - 2-3: 聚合站/SEO 内容农场（信噪比低）
 */
const DOMAIN_AUTHORITY: Record<string, { score: number; label: ResourceValidation["authority_label"] }> = {
  // ── 一级官方文档 (10) ────────────────────────────────────────────────────
  "docs.python.org":          { score: 10, label: "official" },
  "docs.rust-lang.org":       { score: 10, label: "official" },
  "docs.oracle.com":          { score: 10, label: "official" },
  "go.dev":                   { score: 10, label: "official" },
  "kotlinlang.org":           { score: 10, label: "official" },
  "swift.org":                { score: 10, label: "official" },
  "learn.microsoft.com":      { score: 10, label: "official" },
  "docs.microsoft.com":       { score: 10, label: "official" },
  "developer.apple.com":      { score: 10, label: "official" },
  "developer.android.com":    { score: 10, label: "official" },
  "tc39.es":                  { score: 10, label: "official" },
  "html.spec.whatwg.org":     { score: 10, label: "official" },
  "www.w3.org":               { score: 10, label: "official" },
  "arxiv.org":                { score: 10, label: "official" },
  "ocw.mit.edu":              { score: 10, label: "official" },
  "ocw.harvard.edu":          { score: 10, label: "official" },

  // ── 权威平台文档 (9) ─────────────────────────────────────────────────────
  "developer.mozilla.org":    { score: 9, label: "official" },
  "react.dev":                { score: 9, label: "official" },
  "vuejs.org":                { score: 9, label: "official" },
  "angular.io":               { score: 9, label: "official" },
  "nodejs.org":               { score: 9, label: "official" },
  "typescript-lang.org":      { score: 9, label: "official" },
  "typescriptlang.org":       { score: 9, label: "official" },
  "nextjs.org":               { score: 9, label: "official" },
  "tailwindcss.com":          { score: 9, label: "official" },
  "pytorch.org":              { score: 9, label: "official" },
  "tensorflow.org":           { score: 9, label: "official" },
  "scikit-learn.org":         { score: 9, label: "official" },
  "numpy.org":                { score: 9, label: "official" },
  "pandas.pydata.org":        { score: 9, label: "official" },
  "cloud.google.com":         { score: 9, label: "official" },
  "aws.amazon.com":           { score: 9, label: "official" },
  "docs.aws.amazon.com":      { score: 9, label: "official" },

  // ── 顶级学习平台 (8) ─────────────────────────────────────────────────────
  "khanacademy.org":          { score: 8, label: "platform" },
  "coursera.org":             { score: 8, label: "platform" },
  "edx.org":                  { score: 8, label: "platform" },
  "mit.edu":                  { score: 8, label: "platform" },
  "stanford.edu":             { score: 8, label: "platform" },
  "en.wikipedia.org":         { score: 8, label: "community" },
  "zh.wikipedia.org":         { score: 8, label: "community" },
  "mathworld.wolfram.com":    { score: 8, label: "official" },

  // ── 国内高校与课程平台 (7) ──────────────────────────────────────────────
  "icourse163.org":           { score: 7, label: "platform" },  // 中国大学 MOOC
  "xuetangx.com":             { score: 7, label: "platform" },  // 学堂在线
  "imooc.com":                { score: 6, label: "platform" },  // 慕课网
  "chaoxing.com":             { score: 6, label: "platform" },  // 超星学习通

  // ── 优质学习资源 (7) ─────────────────────────────────────────────────────
  "javascript.info":          { score: 7, label: "platform" },
  "realpython.com":           { score: 7, label: "platform" },
  "freecodecamp.org":         { score: 7, label: "platform" },
  "css-tricks.com":           { score: 7, label: "platform" },
  "web.dev":                  { score: 7, label: "official" },
  "leetcode.com":             { score: 7, label: "platform" },
  "hackerrank.com":           { score: 7, label: "platform" },
  "exercism.org":             { score: 7, label: "platform" },
  "brilliant.org":            { score: 7, label: "platform" },
  "3blue1brown.com":          { score: 7, label: "platform" },
  "missing.csail.mit.edu":    { score: 7, label: "official" },

  // ── 社区问答 (6) ────────────────────────────────────────────────────────
  "stackoverflow.com":        { score: 6, label: "community" },
  "github.com":               { score: 6, label: "community" },
  "dev.to":                   { score: 6, label: "community" },
  "hashnode.com":             { score: 6, label: "community" },

  // ── 视频平台 (5) ────────────────────────────────────────────────────────
  "youtube.com":              { score: 5, label: "platform" },
  "bilibili.com":             { score: 5, label: "platform" },

  // ── 入门教程站（内容有争议） (5) ────────────────────────────────────────
  "w3schools.com":            { score: 5, label: "platform" },
  "tutorialspoint.com":       { score: 4, label: "platform" },
  "geeksforgeeks.com":        { score: 4, label: "platform" },

  // ── 技术博客 (4) ────────────────────────────────────────────────────────
  "medium.com":               { score: 4, label: "blog" },
  "juejin.cn":                { score: 4, label: "blog" },
  "cnblogs.com":              { score: 4, label: "blog" },
  "zhihu.com":                { score: 4, label: "blog" },
  "segmentfault.com":         { score: 4, label: "blog" },
};

/** 从 URL 获取权威分，未知域名返回默认值 */
export function getDomainAuthority(url: string): Pick<ResourceValidation, "authority_score" | "authority_label"> {
  const map = (entry: { score: number; label: ResourceValidation["authority_label"] }) =>
    ({ authority_score: entry.score, authority_label: entry.label });

  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");
    // 精确匹配
    if (DOMAIN_AUTHORITY[hostname]) return map(DOMAIN_AUTHORITY[hostname]);
    // 子域名匹配（e.g. docs.python.org → already handled; try parent domain）
    const parts = hostname.split(".");
    for (let i = 1; i < parts.length - 1; i++) {
      const parent = parts.slice(i).join(".");
      if (DOMAIN_AUTHORITY[parent]) {
        // 子域名稍微降 1 分（除非是 docs/developer/learn 前缀，提升权威性）
        const base = DOMAIN_AUTHORITY[parent];
        const prefix = parts[i - 1];
        const bump = ["docs", "developer", "learn", "dev", "api", "reference"].includes(prefix) ? 1 : -1;
        return map({ score: Math.min(10, Math.max(0, base.score + bump)), label: base.label });
      }
    }
  } catch { /* ignore */ }
  return { authority_score: 3, authority_label: "unknown" };
}

// ─── 新鲜度计算 ───────────────────────────────────────────────────────────

function calcFreshness(lastModified: string | null): FreshnessLevel {
  if (!lastModified) return "unknown";
  try {
    const date = new Date(lastModified);
    if (isNaN(date.getTime())) return "unknown";
    const ageMs = Date.now() - date.getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    if (ageDays < 180) return "high";    // < 6 个月
    if (ageDays < 1095) return "medium"; // < 3 年
    return "low";
  } catch {
    return "unknown";
  }
}

// ─── 登录墙检测 ───────────────────────────────────────────────────────────

function isLoginRedirect(finalUrl: string): boolean {
  return /\/(?:login|signin|sign-in|auth|sso)(?:\/|$)/i.test(new URL(finalUrl).pathname);
}

/** 只读有限长度的正文，避免下载整个页面、文件或视频。 */
async function readPagePrefix(response: Response, signal: AbortSignal): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  // 部分响应流在请求中止后仍有挂起的 read，不能继续等待该流。
  const interrupted = Promise.withResolvers<never>();
  const abort = () => interrupted.reject(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  const decoder = new TextDecoder();
  let remaining = 200_000;
  let text = "";
  try {
    while (remaining > 0) {
      signal.throwIfAborted();
      const { done, value } = await Promise.race([reader.read(), interrupted.promise]);
      if (done) break;
      if (!value.byteLength) throw new Error("空的响应数据块");
      text += decoder.decode(value.subarray(0, remaining), { stream: true });
      remaining -= value.byteLength;
    }
    return text + decoder.decode();
  } finally {
    signal.removeEventListener("abort", abort);
    if (!signal.aborted) void reader.cancel().catch(() => {});
  }
}

function isMissingPage(html: string): boolean {
  return [...html.matchAll(/<(title|h1)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].some(([, , heading]) =>
    /^(?:404(?:\s*[-:–]\s*|\s+))?(?:page not found|not found|页面不存在|找不到页面|视频不存在)(?:\s*[|｜–-].*)?$|^404$/i.test(stripHtml(heading)));
}

async function validateUrl(url: string, fetchUrl: typeof safeFetch): Promise<ResourceValidation> {
  const authority = getDomainAuthority(url);
  const seed = catalogEntry(url);
  const start = Date.now();

  // SSRF 防护：拒绝私网/环回/元数据地址，不对其发起请求
  if (!isSafePublicUrl(url)) {
    return { ...authority, url_status: "dead", freshness: "unknown", checked_at: 0 };
  }

  const controller = new AbortController();
  const signal = controller.signal;
  const timer = setTimeout(() => controller.abort(), seed ? 8000 : 2500);
  try {
    // 用 GET 而不是 HEAD：只有拿到正文才能判断「课是否还开着」（FB-05）
    const res = await fetchUrl(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "AutoTask/1.0 (resource-validator)",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
      signal,
    });

    const finalUrl = res.url || url;
    const httpStatus = res.status;
    const lastModifiedHeader = res.headers.get("last-modified");
    const freshness = calcFreshness(lastModifiedHeader);

    const moved = finalUrl !== url;
    const finalPath = new URL(finalUrl).pathname;
    let urlStatus: UrlStatus = "unchecked";
    if (httpStatus === 404 || httpStatus === 410) urlStatus = "not_found";
    else if (httpStatus === 401 || httpStatus === 403) urlStatus = "login_required";
    else if (httpStatus === 408 || httpStatus === 429 || httpStatus >= 500) urlStatus = "timeout";
    else if (httpStatus === 200 || httpStatus === 206) {
      if (isLoginRedirect(finalUrl)) urlStatus = "login_required";
      else if (!moved) urlStatus = "ok";
      else if ((finalPath !== "/" || new URL(url).pathname === "/") && (!isCoursePage(url) || isCoursePage(finalUrl))) urlStatus = "redirect";
    }

    let enrollment: EnrollmentCheck = { status: "unknown" };
    let material = false;
    const reachable = urlStatus === "ok" || urlStatus === "redirect";
    const contentType = res.headers.get("content-type") ?? "";
    if (reachable && (!contentType || /text\/|application\/xhtml\+xml/i.test(contentType))) {
      try {
        const body = await readPagePrefix(res, signal);
        if (isMissingPage(body)) urlStatus = "not_found";
        else {
          enrollment = detectEnrollmentStatus(finalUrl, body);
          // 限精确目录地址。公开讲义可读与当前接受报名是两个独立事实。
          if (seed && enrollment.status !== "ended" && enrollment.status !== "closed") {
            material = !moved && hasStudyMaterial(seed, stripHtml(body));
            enrollment = material
              ? { status: "available", evidence: "已核对公开自学资料目录" }
              : { status: "unknown" };
          }
        }
      } catch {
        if (seed) urlStatus = "timeout";
      }
    } else {
      await res.body?.cancel().catch(() => {});
    }

    return {
      ...authority,
      url_status: urlStatus,
      resolved_url: urlStatus === "redirect" ? finalUrl : undefined,
      verification_version: RESOURCE_VERIFICATION_VERSION,
      http_status: httpStatus,
      freshness,
      last_modified: lastModifiedHeader ?? undefined,
      checked_at: Date.now() - start,
      content_status: enrollment.status,
      study_material: material,
      status_evidence: enrollment.evidence,
    };
  } catch {
    return {
      ...authority,
      url_status: "timeout",
      study_material: false,
      resolved_url: undefined,
      http_status: undefined,
      freshness: "unknown",
      checked_at: Date.now() - start,
      verification_version: RESOURCE_VERIFICATION_VERSION,
      content_status: "unknown",
      status_evidence: undefined,
    };
  } finally {
    clearTimeout(timer);
  }
}

// ─── 批量验证入口 ─────────────────────────────────────────────────────────

/**
 * 批量验证资源列表，原地附加验证字段。
 *
 * - 只验证有 url 的资源（search_only 跳过）
 * - 全部并行，普通链接 2.5s，需读取课程目录正文的精选入口 8s
 *
 * @param resources  原始资源数组（直接修改，返回同一引用）
 */
export async function validateResources(resources: TrustableResource[], fetchUrl = safeFetch): Promise<ValidatedResource[]> {
  const toCheck = resources
    .map((r, i) => ({ r, i, url: r.url }))
    .filter((item): item is { r: TrustableResource; i: number; url: string } => !!item.url);

  const results = await Promise.allSettled(
    toCheck.map(({ url }) => validateUrl(url, fetchUrl))
  );

  const validated = resources as ValidatedResource[];

  results.forEach((result, idx) => {
    const i = toCheck[idx].i;
    validated[i].last_checked_at = new Date().toISOString();
    if (result.status === "fulfilled") {
      Object.assign(validated[i], result.value);
    } else {
      // Promise 本身 reject（不应该发生，因为 validateUrl 内部 catch 了）
      (validated[i] as ValidatedResource).url_status = "dead";
      (validated[i] as ValidatedResource).freshness = "unknown";
      const auth = getDomainAuthority(resources[i].url ?? "");
      (validated[i] as ValidatedResource).authority_score = auth.authority_score;
      (validated[i] as ValidatedResource).authority_label = auth.authority_label;
    }
  });

  // search_only 资源：填入域名权威分（无 URL 时给 0 分）
  resources.forEach((r, i) => {
    if (!r.url) {
      (validated[i] as ValidatedResource).url_status = "unchecked";
      (validated[i] as ValidatedResource).freshness = "unknown";
      (validated[i] as ValidatedResource).authority_score = 0;
      (validated[i] as ValidatedResource).authority_label = "unknown";
      (validated[i] as ValidatedResource).content_status = "unknown";
    }
  });

  return validated;
}
