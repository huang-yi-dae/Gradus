"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { auth, useSessionUser } from "@/lib/auth-shim";
import { methodLabels } from "@/lib/learning-method";
import { previewLearningPreferences, setLearningPreferences, type PreferenceView } from "@/lib/api/learning-preferences";

export function LearningPreferences({ userId, initiallyEnabled }: { userId: string; initiallyEnabled: boolean }) {
  const panel = useId();
  const currentId = useSessionUser((s) => s.auth.user?.id);
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<PreferenceView | null>();
  useEffect(() => {
    if (!open || currentId !== userId) return;
    const controller = new AbortController();
    void previewLearningPreferences(controller.signal).then((result) => {
      if (controller.signal.aborted || auth.user?.id !== userId) return;
      setView(result.ok ? result.data : null);
      if (result.ok) setEnabled(result.data.enabled);
    });
    return () => controller.abort();
  }, [open, userId, currentId]);

  async function toggle() {
    if (busy || auth.user?.id !== userId) return;
    setBusy(true);
    setError("");
    const result = await setLearningPreferences(!enabled);
    if (auth.user?.id !== userId) return;
    if (result.ok) setEnabled(result.data.enabled);
    else setError("设置未保存，请重试。");
    setBusy(false);
  }

  if (currentId !== userId) return null;
  const summary = view?.summary;
  const methods = summary?.methods.filter((m) => m.completed || m.due);
  return (
    <section aria-label="参考学习记录" className="space-y-2 border-t border-bd-card pt-4 text-body-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold text-ink">参考学习记录</h4>
        <span role="status" className="text-text-2">{enabled ? "已开启" : "未开启"}</span>
      </div>
      <p className="text-text-2">开启后，规划时会将近 90 天的学习节奏和方式建议发送给模型。不会附上历史任务原文或逐条评价。</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" disabled={busy} aria-expanded={open} aria-controls={panel}
          onClick={() => { setView(undefined); setOpen(!open); }}>{open ? "收起" : "查看记录与建议"}</Button>
        {(enabled || view) && <Button type="button" size="sm" variant="secondary" onClick={toggle}
          disabled={busy || (open && view === undefined)}>{busy ? "正在保存…" : enabled ? "停止参考" : "开启参考"}</Button>}
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      <div id={panel} hidden={!open} className="space-y-2 text-text-2">
        {view === null ? <p role="alert">读取失败，请收起后重试。</p> : !summary ? <p>正在读取…</p> : <>
          <p>近 90 天打卡 {summary.activeDays} 天{summary.median !== null && `，打卡日完成步数中位数为 ${summary.median}`}。</p>
          <p>比预计快 {summary.pace.faster} 次 · 符合预期 {summary.pace.as_expected} 次 · 比预计慢 {summary.pace.slower} 次</p>
          {summary.unclassified > 0 && <p>有 {summary.unclassified} 个已完成步骤未标注学习方式，仅计入学习节奏。</p>}
          {!!methods?.length && <ul className="divide-y divide-bd-card">
            {methods.map((m) => <li className="py-2" key={m.method}>
              <p className="font-bold text-ink">{methodLabels[m.method]} · 完成 {m.completed} 步</p>
              <p>很喜欢 {m.liked} · 一般 {m.neutral} · 不喜欢 {m.disliked}</p>
              {m.due > 0 && <p>已到期 {m.due} 步，其中完成 {m.finishedDue} 步</p>}
            </li>)}
          </ul>}
          <p className="font-bold text-ink">当前建议</p>
          {view?.hints.length ? <ul className="list-disc space-y-1 pl-4">
            {view.hints.map((hint) => <li key={hint}>{hint}</li>)}
          </ul> : <p>暂未发现稳定偏好。用同一种方式学习后评价至少 3 次，可帮助判断是否适合你。</p>}
        </>}
      </div>
    </section>
  );
}
