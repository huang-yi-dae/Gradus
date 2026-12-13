"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recheckResource, submitResourceRating, type LibraryPage } from "@/lib/api/resources";
import { excludesRecommendation, ratingLabels, type ResourceRating } from "@/lib/resources/resource-rating";
import { verificationExpired } from "@/lib/resources/resource-availability";
import { personalPriority, priorityLabels } from "@/lib/resources/resource-priority";
import { catalogEntry } from "@/lib/resources/course-catalog";
import { publicCourseUrl } from "@/lib/resources/course-review-policy";

type Item = LibraryPage["items"][number];
const statusLabels: Record<string, string> = {
  missing: "链接失效", closed: "课程已关闭", ended: "课程已结课", open: "确认开放",
  reachable: "链接可达", unknown: "暂时无法确认", material: "公开资料可学",
};

export function LibraryResource({ item }: { item: Item }) {
  const [rating, setRating] = useState(item.rating);
  const [check, setCheck] = useState<Pick<Item, "checkedAt" | "usable" | "checkStatus">>(item);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<"rating" | "check" | null>(null);
  const [error, setError] = useState("");
  const outdated = excludesRecommendation(rating);
  const stale = !check.checkStatus || verificationExpired(check.checkedAt)
    || (!!catalogEntry(item.url) && check.checkStatus !== "material");
  const label = stale && check.usable ? "待复检" : statusLabels[check.checkStatus ?? "unknown"];
  const canOpen = check.usable && !stale && !outdated;
  const tier = personalPriority(item.baseTier, rating, canOpen);

  async function rate(value: ResourceRating | null) {
    setBusy("rating");
    setError("");
    const result = await submitResourceRating(item.url, value);
    if (result.ok) {
      setRating(result.data.rating);
      setEditing(false);
    } else setError("评价未保存，请稍后重试。");
    setBusy(null);
  }

  async function verify() {
    setBusy("check");
    setError("");
    const result = await recheckResource(item.url);
    if (result.ok) setCheck(result.data);
    else setError(result.status === 429 ? "复检次数较多，请稍后再试。" : "复检失败，请稍后重试。");
    setBusy(null);
  }

  return (
    <li className="py-3">
      {canOpen ? (
        <a className="flex items-start gap-2 font-bold text-ink hover:underline" href={item.url}
          target="_blank" rel="noopener noreferrer">
          <span className="min-w-0 [overflow-wrap:anywhere]">{item.title}</span>
          <ExternalLink size={15} strokeWidth={2} className="mt-1 shrink-0" aria-hidden="true" />
        </a>
      ) : <p className="break-words font-bold text-text-2">{item.title}</p>}
      <p className="mt-1 break-all text-caption text-text-2" role="status">
        {item.platform} · {new Date(check.checkedAt).toLocaleDateString("zh-CN")} · {label}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {tier && <span className="text-caption font-bold text-ink">{tier} · {priorityLabels[tier]}</span>}
        <Button size="xs" variant="secondary" aria-expanded={editing} disabled={!!busy}
          onClick={() => setEditing(!editing)}>{rating ? `我的评价 · ${ratingLabels[rating]}` : "评价资源"}</Button>
        <Button size="xs" variant="ghost" disabled={!!busy} onClick={verify}>
          {busy === "check" ? "检查中…" : "重新检查"}
        </Button>
        {!canOpen && <Button size="xs" variant="link" render={<a target="_blank" rel="noopener noreferrer"
          href={`https://www.google.com/search?q=${encodeURIComponent(item.title)}`} />}>查找替代资源</Button>}
      </div>
      {outdated && <p className="mt-2 text-caption text-text-2">按你的评价，后续规划将跳过此链接。</p>}
      {editing && <div role="group" aria-label="我的评价" className="mt-2 flex flex-wrap gap-2">
        {item.hits > 0 && publicCourseUrl(item.url) && <p className="w-full text-caption text-text-2">
          评价会参与公开课程的汇总筛选。审核人只能看到达标的公开网址，看不到你的身份和个人评价。
        </p>}
        {(Object.keys(ratingLabels) as ResourceRating[]).map((value) => (
          <Button key={value} size="xs" variant={rating === value ? "default" : "outline"}
            aria-pressed={rating === value} disabled={!!busy} onClick={() => void rate(value)}>{ratingLabels[value]}</Button>
        ))}
        {rating && <Button size="xs" variant="ghost" disabled={!!busy} onClick={() => void rate(null)}>取消评价</Button>}
      </div>}
      {error && <p role="alert" className="mt-2 text-caption text-error">{error}</p>}
    </li>
  );
}
