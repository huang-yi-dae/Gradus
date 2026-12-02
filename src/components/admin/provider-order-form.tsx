"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useId, useState } from "react";
import { Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface OrderState<Id> {
  order: Id[];
  configured: Id[];
  custom: boolean;
}

interface Props<Id extends string> {
  title: string;
  description: string;
  labels: Record<Id, string>;
  initial: OrderState<Id>;
  save: (order: Id[] | null) => Promise<OrderState<Id>>;
}

export function ProviderOrderForm<Id extends string>({ title, description, labels, initial, save }: Props<Id>) {
  const heading = useId();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.order);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const changed = draft.some((id, index) => id !== saved.order[index]);

  function move(index: number, step: -1 | 1) {
    setFeedback(null);
    setDraft(current => {
      const next = [...current];
      const target = index + step;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function submit(order: Id[] | null) {
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await save(order);
      setSaved(updated);
      setDraft(updated.order);
      setFeedback({ error: false, text: order ? "调用顺序已保存" : "已恢复默认设置" });
    } catch (error) {
      setFeedback({ error: true, text: error instanceof Error ? error.message : "保存失败，请重试。" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0 space-y-4 rounded-card border border-bd-card bg-card p-5" aria-labelledby={heading}>
      <div className="space-y-1">
        <h2 id={heading} className="font-chromatic text-title-sm font-bold">{title}</h2>
        <p className="text-body-sm text-text-2">{description} 未配置的来源会跳过。</p>
      </div>
      <ol className="divide-y divide-bd-card border-y border-bd-card">
        {draft.map((id, index) => (
          <li key={id} className="flex items-center gap-2 py-2">
            <span className="min-w-0 flex-1 text-body font-bold">{labels[id]}</span>
            {saved.configured.includes(id) ? null : <Tag>未配置</Tag>}
            <Button type="button" variant="ghost" size="icon-sm" aria-label={"上移 " + labels[id]}
              disabled={saving || index === 0} onClick={() => move(index, -1)}>
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={"下移 " + labels[id]}
              disabled={saving || index === draft.length - 1} onClick={() => move(index, 1)}>
              <ArrowDown aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={saving || (saved.custom && !changed)} onClick={() => { void submit(draft); }}>
          保存顺序
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={saving || (!saved.custom && !changed)} onClick={() => { void submit(null); }}>
          恢复默认
        </Button>
        {saving ? <span role="status" className="text-body-sm text-text-2">正在保存…</span> : null}
      </div>
      {feedback ? <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-body-sm text-error" : "text-body-sm text-success"}>{feedback.text}</p> : null}
    </section>
  );
}
