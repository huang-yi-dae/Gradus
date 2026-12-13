"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { auth } from "@/lib/auth-shim";
import { fetchUserInstruction, saveUserInstruction } from "@/lib/api/user-instruction";
import { MAX_USER_INSTRUCTION_LENGTH } from "@/lib/ai/user-instruction";
import { LearningPreferences } from "./learning-preferences";

export function UserInstructionForm({ userId }: { userId: string }) {
  const zh = useChinese();
  const heading = useId();
  const editor = useId();
  const [loaded, setLoaded] = useState(false);
  const [historyEnabled, setHistoryEnabled] = useState(false);
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const saveRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchUserInstruction(controller.signal).then((data) => {
      if (controller.signal.aborted || auth.user?.id !== userId) return;
      setValue(data.instruction);
      setSaved(data.instruction);
      setHistoryEnabled(data.useLearningHistory === true);
      setLoaded(true);
    }).catch(() => {
      if (!controller.signal.aborted && auth.user?.id === userId)
        setError((zh ? "读取规划说明失败，请重试。" : "读取规划 instruction 失败，请重试。"));
    });
    return () => {
      controller.abort();
      saveRequest.current?.abort();
    };
  }, [userId, loadingAttempt, zh]);

  async function submit() {
    if (!loaded || saveRequest.current || value === saved || auth.user?.id !== userId) return;
    const controller = new AbortController();
    saveRequest.current = controller;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const data = await saveUserInstruction(value, controller.signal);
      if (controller.signal.aborted || auth.user?.id !== userId) return;
      setValue(data.instruction);
      setSaved(data.instruction);
      setMessage(data.instruction ? (zh ? "规划说明已保存。" : "规划 instruction 已保存。") : (zh ? "规划说明已清空。" : "规划 instruction 已清空。"));
    } catch {
      if (!controller.signal.aborted && auth.user?.id === userId)
        setError("保存失败，编辑内容已保留。请重试。");
    } finally {
      if (saveRequest.current === controller) saveRequest.current = null;
      if (!controller.signal.aborted && auth.user?.id === userId) setSaving(false);
    }
  }

  return (
    <section aria-labelledby={heading} className="space-y-2">
      <h3 id={heading} className="text-body-lg font-bold text-ink">{zh ? "规划说明" : "规划 instruction"}</h3>
      <p className="text-body-sm text-text-2">
        你可以写下学习偏好、可用时间和希望避免的安排。下次规划时，你写的要求优先于历史建议。
      </p>
      {loaded ? (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <label htmlFor={editor} className="sr-only">{zh ? "编辑规划说明" : "编辑规划 instruction"}</label>
          <Textarea id={editor} rows={5} value={value} maxLength={MAX_USER_INSTRUCTION_LENGTH} disabled={saving}
            onChange={(event) => { setValue(event.target.value); setMessage(""); }} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" variant="app" disabled={saving || value === saved}>
              {saving ? "正在保存…" : "保存"}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={saving || !value}
              onClick={() => { setValue(""); setMessage("已清空编辑区，保存后生效。"); }}>清空编辑区</Button>
            <span className="text-body-sm text-text-2">{value.length} / {MAX_USER_INSTRUCTION_LENGTH}</span>
          </div>
        </form>
      ) : error ? (
        <Button type="button" size="sm" variant="outline" onClick={() => {
          setError("");
          setLoadingAttempt((attempt) => attempt + 1);
        }}>重新读取</Button>
      ) : <p role="status" className="text-body-sm text-text-2">正在读取…</p>}
      {message && <p role="status" className="text-body-sm text-text-2">{message}</p>}
      {error && <p role="alert" className="text-body-sm text-error">{error}</p>}
      {loaded && <LearningPreferences key={userId} userId={userId} initiallyEnabled={historyEnabled} />}
    </section>
  );
}
