"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { loadCourseReviews, submitCourseReview } from "@/lib/api/course-reviews";
import { useSessionUser } from "@/lib/auth-shim";
import type { ReviewAction, ReviewRow } from "@/lib/resources/course-review-policy";
import { CourseReviewItem } from "./course-review-item";

const sections = { pending: "待审核", approved: "已收录", rejected: "已排除" };
const feedback = {
  approve: "已加入精选课程。", reject: "已排除该课程。", withdraw: "已从精选课程撤下。", reopen: "已重新评估，达标后会进入待审核列表。",
};

export function CourseReviewList() {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const [section, setSection] = useState<ReviewRow["decision"]>("pending");
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ owner: typeof userId; version: number; rows?: ReviewRow[] }>();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState<{ url: string; text: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void loadCourseReviews(controller.signal).then((response) => {
      if (!controller.signal.aborted) {
        setResult({ owner: userId, version, rows: response.ok ? response.data : undefined });
      }
    });
    return () => controller.abort();
  }, [version, userId]);
  const current = result && result.owner === userId && result.version === version ? result : null;
  const list = current?.rows?.filter((row) => row.decision === section);

  async function decide(input: ReviewAction) {
    setBusy(input.url);
    setMessage("");
    setFailure(undefined);
    const response = await submitCourseReview(input);
    if (response.ok) {
      setMessage(feedback[input.action]);
      setVersion((v) => v + 1);
    } else {
      setFailure({ url: input.url, text: response.status ? response.message : "网络异常，请稍后重试。" });
    }
    setBusy("");
  }

  return (
    <section className="space-y-4" aria-label="公开课程审核列表">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(sections) as Array<keyof typeof sections>).map((key) => (
          <Button size="sm" key={key} aria-pressed={section === key} variant={section === key ? "default" : "outline"}
            disabled={!!busy} onClick={() => { setMessage(""); setSection(key); }}>
            {sections[key]}{current?.rows && `（${current.rows.filter((r) => r.decision === key).length}）`}
          </Button>
        ))}
        <Button size="sm" variant="ghost" disabled={!!busy || !current}
          onClick={() => { setFailure(undefined); setMessage(""); setVersion((v) => v + 1); }}>刷新</Button>
      </div>
      <p className="text-body-sm text-text-2" role="status">
        {message} {!current ? "正在读取课程…" : !list ? "读取失败，请刷新重试。" : !list.length ? "此分组暂无课程。" : ""}
      </p>
      {list?.map((row) => <CourseReviewItem key={row.url} row={row} onDecide={decide} busy={busy}
        error={failure?.url === row.url ? failure.text : undefined} />)}
    </section>
  );
}
