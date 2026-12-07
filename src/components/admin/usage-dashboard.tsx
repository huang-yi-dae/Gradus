"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/utils/utils";

/**
 * 用量看板：筛选 + 汇总 + 分组 + 最近记录。
 *
 * 数据来自 /api/admin/usage，聚合都在服务端 SQL 里做完，这里只负责展示。
 */

type GroupBy = "day" | "provider" | "model" | "user" | "kind";

interface Totals {
  calls: number;
  failures: number;
  empties: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  avgLatencyMs: number;
}

interface GroupRow {
  key: string;
  calls: number;
  failures: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
}

interface LogRow {
  id: string;
  createdAt: string;
  userId: string | null;
  kind: string;
  route: string | null;
  provider: string;
  vendor: string | null;
  model: string | null;
  status: string;
  errorCode: string | null;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  latencyMs: number;
  resultCount: number | null;
}

interface Report {
  groupBy: GroupBy;
  totals: Totals;
  groups: GroupRow[];
  rows: LogRow[];
}

const KIND_OPTIONS = [
  { value: "", label: "全部类型" },
  { value: "planning_chat", label: "新建任务对话" },
  { value: "analyze", label: "计划生成" },
  { value: "search", label: "资源检索" },
];

const PROVIDER_OPTIONS = [
  { value: "", label: "全部来源" },
  { value: "gemini", label: "Gemini" },
  { value: "byok", label: "OpenAI 兼容端点" },
  { value: "doubao", label: "豆包检索" },
  { value: "yuanbao", label: "腾讯云元宝" },
  { value: "bocha", label: "博查" },
  { value: "tavily", label: "Tavily" },
  { value: "serpapi", label: "SerpAPI" },
  { value: "brave", label: "Brave" },
];

const GROUP_OPTIONS: Array<{ value: GroupBy; label: string; column: string }> = [
  { value: "day", label: "按天", column: "日期" },
  { value: "provider", label: "按来源", column: "来源" },
  { value: "model", label: "按模型", column: "模型" },
  { value: "user", label: "按用户", column: "用户" },
  { value: "kind", label: "按类型", column: "类型" },
];

const KIND_LABELS: Record<string, string> = {
  planning_chat: "对话",
  analyze: "计划",
  search: "检索",
  other: "其他",
};

const STATUS_LABELS: Record<string, string> = {
  ok: "成功",
  error: "失败",
  empty: "无结果",
};

function dayString(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function compact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

const selectClass =
  "h-8 rounded-field border border-bd-card bg-card px-2 text-caption text-ink outline-none focus:border-error";
const inputClass = selectClass;

export function UsageDashboard() {
  const [from, setFrom] = useState(() => dayString(-6));
  const [to, setTo] = useState(() => dayString(0));
  const [kind, setKind] = useState("");
  const [provider, setProvider] = useState("");
  const [userId, setUserId] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("day");
  const [nonce, setNonce] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(() => {
    const params = new URLSearchParams({ from, to, groupBy, limit: "100", r: String(nonce) });
    if (kind) params.set("kind", kind);
    if (provider) params.set("provider", provider);
    if (userId.trim()) params.set("userId", userId.trim());
    return params.toString();
  }, [from, to, kind, provider, userId, groupBy, nonce]);

  // loading 从「已加载的查询串」推导，不在 effect 里同步 setState
  const loading = loadedQuery !== query;

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/admin/usage?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as (Report & { ok?: boolean; error?: string }) | null;
        if (!response.ok || !data?.ok) throw new Error(data?.error ?? "加载失败。");
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setReport(data);
        setError(null);
        setLoadedQuery(query);
      })
      .catch((reason) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : "加载失败。");
        setLoadedQuery(query);
      });
    return () => controller.abort();
  }, [query]);

  const totals = report?.totals;
  const cacheRate = totals && totals.promptTokens > 0
    ? `${((totals.cachedTokens / totals.promptTokens) * 100).toFixed(1)}%`
    : "0%";
  const groupColumn = GROUP_OPTIONS.find(option => option.value === (report?.groupBy ?? groupBy))?.column ?? "维度";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2 rounded-card border border-bd-card bg-card p-3">
        <label className="flex flex-col gap-1 text-micro text-text-2">
          起始日期
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-micro text-text-2">
          结束日期
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-micro text-text-2">
          类型
          <select value={kind} onChange={(event) => setKind(event.target.value)} className={selectClass}>
            {KIND_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-micro text-text-2">
          来源
          <select value={provider} onChange={(event) => setProvider(event.target.value)} className={selectClass}>
            {PROVIDER_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-micro text-text-2">
          用户 ID
          <input
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            placeholder="可留空"
            className={cn(inputClass, "w-40 placeholder:text-text-3")}
          />
        </label>
        <label className="flex flex-col gap-1 text-micro text-text-2">
          聚合维度
          <select value={groupBy} onChange={(event) => setGroupBy(event.target.value as GroupBy)} className={selectClass}>
            {GROUP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <Button variant="outline" size="sm" onClick={() => setNonce(value => value + 1)} disabled={loading}>
          {loading ? "查询中…" : "刷新"}
        </Button>
      </div>

      {error && (
        <p role="alert" className="rounded-card border border-error/30 bg-error-soft px-3 py-2 text-caption text-error">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "调用总数", value: totals ? compact(totals.calls) : "-" },
          { label: "失败", value: totals ? compact(totals.failures) : "-" },
          { label: "输入 tokens", value: totals ? compact(totals.promptTokens) : "-" },
          { label: "缓存命中", value: totals ? compact(totals.cachedTokens) : "-" },
          { label: "命中率", value: totals ? cacheRate : "-" },
          { label: "平均耗时", value: totals ? `${totals.avgLatencyMs} ms` : "-" },
        ].map(card => (
          <div key={card.label} className="rounded-card border border-bd-card bg-card px-3 py-2">
            <p className="text-micro text-text-2">{card.label}</p>
            <p className="mt-1 text-body font-semibold text-ink">{card.value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="text-caption font-semibold text-ink">分组汇总</h2>
        <div className="overflow-x-auto rounded-card border border-bd-card bg-card">
          <table className="w-full min-w-[640px] border-collapse text-caption">
            <thead className="bg-cream-light text-micro text-text-2">
              <tr>
                <th className="px-3 py-2 text-left font-medium">{groupColumn}</th>
                <th className="px-3 py-2 text-right font-medium">调用</th>
                <th className="px-3 py-2 text-right font-medium">失败</th>
                <th className="px-3 py-2 text-right font-medium">输入</th>
                <th className="px-3 py-2 text-right font-medium">缓存</th>
                <th className="px-3 py-2 text-right font-medium">输出</th>
              </tr>
            </thead>
            <tbody>
              {(report?.groups ?? []).map(row => (
                <tr key={row.key} className="border-t border-bd-card">
                  <td className="px-3 py-2 text-ink">{row.key || "-"}</td>
                  <td className="px-3 py-2 text-right text-ink">{row.calls}</td>
                  <td className={cn("px-3 py-2 text-right", row.failures > 0 ? "text-error" : "text-text-2")}>{row.failures}</td>
                  <td className="px-3 py-2 text-right text-text-2">{compact(row.promptTokens)}</td>
                  <td className="px-3 py-2 text-right text-text-2">{compact(row.cachedTokens)}</td>
                  <td className="px-3 py-2 text-right text-text-2">{compact(row.completionTokens)}</td>
                </tr>
              ))}
              {report && report.groups.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-text-2">这个区间还没有调用记录。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-caption font-semibold text-ink">最近调用</h2>
        <div className="overflow-x-auto rounded-card border border-bd-card bg-card">
          <table className="w-full min-w-[900px] border-collapse text-caption">
            <thead className="bg-cream-light text-micro text-text-2">
              <tr>
                <th className="px-3 py-2 text-left font-medium">时间</th>
                <th className="px-3 py-2 text-left font-medium">用户</th>
                <th className="px-3 py-2 text-left font-medium">类型</th>
                <th className="px-3 py-2 text-left font-medium">来源</th>
                <th className="px-3 py-2 text-left font-medium">模型</th>
                <th className="px-3 py-2 text-left font-medium">状态</th>
                <th className="px-3 py-2 text-right font-medium">输入</th>
                <th className="px-3 py-2 text-right font-medium">缓存</th>
                <th className="px-3 py-2 text-right font-medium">输出</th>
                <th className="px-3 py-2 text-right font-medium">耗时</th>
                <th className="px-3 py-2 text-right font-medium">结果</th>
              </tr>
            </thead>
            <tbody>
              {(report?.rows ?? []).map(row => (
                <tr key={row.id} className="border-t border-bd-card">
                  <td className="whitespace-nowrap px-3 py-2 text-text-2">
                    {new Date(row.createdAt).toLocaleString("zh-CN", { hour12: false })}
                  </td>
                  <td className="max-w-[140px] truncate px-3 py-2 text-text-2">{row.userId ?? "匿名"}</td>
                  <td className="px-3 py-2 text-text-2">{KIND_LABELS[row.kind] ?? row.kind}</td>
                  <td className="px-3 py-2 text-ink">
                    {row.provider}
                    {row.vendor && row.vendor !== row.provider && (
                      <span className="ml-1 text-text-3">/ {row.vendor}</span>
                    )}
                  </td>
                  <td className="max-w-[160px] truncate px-3 py-2 text-text-2">{row.model ?? "-"}</td>
                  <td className={cn("px-3 py-2", row.status === "ok" ? "text-text-2" : "text-error")}>
                    {STATUS_LABELS[row.status] ?? row.status}
                    {row.errorCode && <span className="ml-1 text-text-3">{row.errorCode}</span>}
                  </td>
                  <td className="px-3 py-2 text-right text-text-2">{row.promptTokens}</td>
                  <td className="px-3 py-2 text-right text-text-2">{row.cachedTokens}</td>
                  <td className="px-3 py-2 text-right text-text-2">{row.completionTokens}</td>
                  <td className="px-3 py-2 text-right text-text-2">{row.latencyMs} ms</td>
                  <td className="px-3 py-2 text-right text-text-2">{row.resultCount ?? "-"}</td>
                </tr>
              ))}
              {report && report.rows.length === 0 && (
                <tr><td colSpan={11} className="px-3 py-6 text-center text-text-2">这个区间还没有调用记录。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
