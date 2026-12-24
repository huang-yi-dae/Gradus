"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Mono } from "@/components/ui/eyebrow";
import { Textarea } from "@/components/ui/input";
import {
  getNotesSnapshot,
  getServerNotesSnapshot,
  hydrateNotesStore,
  saveSubtaskNote,
  subscribeNotes,
} from "@/features/notes/store";

interface SubtaskNotesBoxProps {
  subtaskId: string;
  subtaskTitle: string;
  readOnly?: boolean;
}

/**
 * 子任务随手学习笔记（借鉴 Obsidian / Readwise 即时记录）：
 * 自动防抖保存到本地，切换子任务或关闭弹层前自动落盘防止丢字，支持一键复制 Markdown。
 */
export function SubtaskNotesBox({ subtaskId, subtaskTitle, readOnly = false }: SubtaskNotesBoxProps) {
  const notesMap = useSyncExternalStore(subscribeNotes, getNotesSnapshot, getServerNotesSnapshot);
  const storedText = notesMap[subtaskId]?.text ?? "";
  const [draftState, setDraftState] = useState<{ id: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const pendingRef = useRef<{ id: string; text: string } | null>(null);

  useEffect(() => {
    hydrateNotesStore();
  }, []);

  const value = draftState?.id === subtaskId ? draftState.text : storedText;
  const dirty = value !== storedText;

  useEffect(() => {
    if (!dirty || readOnly) {
      pendingRef.current = null;
      return;
    }
    pendingRef.current = { id: subtaskId, text: value };
    const timer = window.setTimeout(() => {
      pendingRef.current = null;
      saveSubtaskNote(subtaskId, value);
    }, 300);
    return () => {
      window.clearTimeout(timer);
      if (pendingRef.current && pendingRef.current.id === subtaskId) {
        const toFlush = pendingRef.current;
        pendingRef.current = null;
        saveSubtaskNote(toFlush.id, toFlush.text);
      }
    };
  }, [dirty, readOnly, subtaskId, value]);

  const handleCopy = async () => {
    const content = value.trim();
    if (!content) return;
    const md = `## ${subtaskTitle}\n\n${content}`;
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <NotebookPen size={12} strokeWidth={2} className="text-text-3" aria-hidden="true" />
          <Eyebrow kind="label" className="mb-0">学习笔记</Eyebrow>
        </span>
        <div className="flex items-center gap-2">
          {value.trim() ? (
            <Mono className="text-2xs text-text-3">{dirty ? "保存中…" : "已自动保存"}</Mono>
          ) : null}
          {value.trim() ? (
            <Button variant="ghost" size="xs" onClick={handleCopy} className="h-6 px-2 text-2xs">
              {copied ? <Check size={12} strokeWidth={2} /> : <Copy size={12} strokeWidth={2} />}
              {copied ? "已复制" : "复制"}
            </Button>
          ) : null}
        </div>
      </div>
      <Textarea
        rows={3}
        disabled={readOnly}
        value={value}
        onChange={(e) => setDraftState({ id: subtaskId, text: e.target.value })}
        onBlur={() => {
          if (dirty && !readOnly) {
            pendingRef.current = null;
            saveSubtaskNote(subtaskId, value);
          }
        }}
        placeholder={readOnly ? "暂无笔记" : "随手记录核心概念、易错点或复习提问（自动保存）…"}
        aria-label="学习笔记"
        className="min-h-[76px] resize-y text-body leading-relaxed"
      />
    </div>
  );
}
