"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CourseDetails, ReviewAction, ReviewRow } from "@/lib/resources/course-review-policy";

type Props = { row: ReviewRow; onDecide: (input: ReviewAction) => void; busy: string; error?: string };

export function CourseReviewItem({ row, onDecide, busy, error }: Props) {
  const [language, setLanguage] = useState<CourseDetails["language"]>("zh");
  const [level, setLevel] = useState<CourseDetails["level"]>("beginner");
  const { url, decision, details } = row;
  return (
    <article className="space-y-3 rounded-card border border-bd-card bg-card p-5 text-body-sm">
      {details && <p className="font-bold">{details.title} · {details.tags.join("、")}</p>}
      <a className="block break-all underline" href={url} target="_blank" rel="noopener noreferrer">核对原页 · {url}</a>
      {decision === "pending" ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const title = String(data.get("title")).trim();
          const tags = [...new Set(String(data.get("tags")).split(/[,，、]/).map((tag) => tag.trim()).filter(Boolean))];
          onDecide({ url, action: "approve", details: { title, tags, language, level } });
        }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">公开课程名称
              <Input name="title" minLength={2} maxLength={100} required placeholder="按课程原页填写" />
            </label>
            <label className="space-y-1">检索关键词
              <Input name="tags" required maxLength={263} placeholder="1 至 8 个，用逗号分隔，每个 2 至 32 字" />
            </label>
          </div>
          <div className="flex flex-wrap gap-4">
            <div role="group" aria-label="授课语言" className="flex gap-2">
              {(["zh", "en"] as const).map((item) => <Button key={item} type="button" size="xs"
                variant={item === language ? "secondary" : "outline"} aria-pressed={item === language}
                onClick={() => setLanguage(item)}>{item === "zh" ? "中文" : "英文"}</Button>)}
            </div>
            <div role="group" aria-label="课程难度" className="flex gap-2">
              {(["beginner", "intermediate"] as const).map((item) => <Button key={item} type="button" size="xs"
                variant={item === level ? "secondary" : "outline"} aria-pressed={item === level}
                onClick={() => setLevel(item)}>{item === "beginner" ? "入门" : "进阶"}</Button>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="submit" disabled={!!busy}>复核并收录</Button>
            <Button size="sm" type="button" variant="ghost" disabled={!!busy}
              onClick={() => onDecide({ url, action: "reject" })}>排除</Button>
          </div>
        </form>
      ) : (
        <Button size="sm" disabled={!!busy} variant={decision === "approved" ? "destructive" : "outline"}
          onClick={() => onDecide({ url, action: decision === "approved" ? "withdraw" : "reopen" })}>
          {decision === "approved" ? "撤下课程" : "重新评估"}
        </Button>
      )}
      {busy === url && <p role="status">正在处理…</p>}
      {error && <p className="text-error" role="alert">{error}</p>}
    </article>
  );
}
