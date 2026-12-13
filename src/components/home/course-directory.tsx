"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCourse, fetchPublishedCourses } from "@/lib/api/resources";
import { courses, sources, type Course } from "@/lib/resources/course-catalog";
import { basePriority } from "@/lib/resources/resource-priority";

export function CourseDirectory({ onSaved }: { onSaved: () => void }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<{ url: string; message: string }>();
  const [reviewed, setReviewed] = useState<Course[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    void fetchPublishedCourses(controller.signal).then((response) => {
      if (!controller.signal.aborted) setReviewed(response.ok ? response.data : null);
    });
    return () => controller.abort();
  }, []);
  const filtered = [...courses, ...(reviewed ?? [])].filter((course) =>
    [course.title, ...course.tags, course.language === "zh" ? "中文" : "英文",
      course.level === "beginner" ? "入门" : "进阶", ...course.refs.map((ref) => sources[ref])]
      .some((s) => s.toLowerCase().includes(query.trim().toLowerCase())));

  async function save(url: string) {
    setBusy(url);
    setError(undefined);
    const result = await addCourse(url);
    if (result.ok) return onSaved();
    setBusy("");
    setError({ url, message: result.status === 429 ? "检查次数较多，请稍后再试。" : result.status === 422
      ? "暂时无法确认学习资料可用，请稍后再试或选择其他课程。" : "暂时无法加入，请稍后重试。" });
  }

  return (
    <>
      <Input type="search" aria-label="搜索精选课程" placeholder="搜索课程、主题或语言" value={query}
        onChange={(event) => setQuery(event.target.value)} disabled={!!busy} maxLength={100} />
      <p className="mt-3 text-caption text-text-2">
        往期公开资料可用于自学。平台课程的报名、费用和学习期限以原页为准。多来源课程初评为 A，其他精选课程为 B。
      </p>
      <p className="mt-2 text-caption text-text-2" role="status">
        {reviewed === undefined ? "正在加载审核通过的课程…" : reviewed === null
          ? "暂时只能查看初始课程，重新打开可重试。" : `共 ${filtered.length} 门课程`}
      </p>
      {!filtered.length && <p className="mt-4 text-body-sm text-text-2" role="status">没有匹配的课程，试试其他关键词。</p>}
      <ul className="divide-y divide-bd-card">
        {filtered.map((course) => (
          <li className="py-3" key={course.url}>
            <p className="font-bold text-ink">{course.title}</p>
            <p className="mt-1 text-caption text-text-2">
              {course.language === "zh" ? "中文" : "英文"} · {course.level === "beginner" ? "入门" : "进阶"}
              {" · 初评 "}{basePriority(course.url, 0, !course.refs.length)} · {new URL(course.url).hostname}
              {!course.refs.length && " · 平台课程"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="xs" disabled={!!busy} onClick={() => void save(course.url)}>
                {busy === course.url ? "检查中…" : "验证并加入"}
              </Button>
              {course.refs.map((ref) => (
                <a key={ref} className="break-all text-caption text-text-2 underline"
                  href={`https://github.com/${sources[ref]}`} target="_blank" rel="noopener noreferrer">{sources[ref]}</a>
              ))}
            </div>
            {error?.url === course.url && <p className="mt-2 text-body-sm text-error" role="alert">{error.message}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
