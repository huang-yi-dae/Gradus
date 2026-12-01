"use client";

import { useLayoutEffect, useEffectEvent, type RefObject } from "react";

const TABBABLE = [
  "a[href]", "button", "input:not([type=hidden])", "select", "textarea",
  "summary", "[contenteditable=true]", "[tabindex]",
].join(",");

function topPanel(): HTMLElement | null {
  let top: HTMLElement | null = null;
  for (const panel of document.querySelectorAll<HTMLElement>("[data-modal-layer]")) {
    if (!top || Number(panel.dataset.modalLayer) >= Number(top.dataset.modalLayer)) top = panel;
  }
  return top;
}

export function useModalFocus(
  panelRef: RefObject<HTMLDivElement | null>,
  open: boolean,
  busy: boolean,
  onClose: () => void,
) {
  const close = useEffectEvent(() => { if (!busy) onClose(); });
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const previous = document.activeElement as HTMLElement | null;
    if (topPanel() === panel) panel.focus();

    const onKey = (event: KeyboardEvent) => {
      if (topPanel() !== panel) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const candidates = Array.from(panel.querySelectorAll<HTMLElement>(TABBABLE))
        .filter((node) => node.tabIndex >= 0
          && !node.matches(":disabled")
          && !node.closest("[hidden],[inert],[aria-hidden=true]")
          && window.getComputedStyle(node).visibility !== "hidden"
          && (typeof node.checkVisibility !== "function" || node.checkVisibility()))
        .sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
      const active = document.activeElement;
      const edge = event.shiftKey ? candidates[0] : candidates.at(-1);
      if (edge && candidates.some((node) => node === active) && active !== edge) return;
      event.preventDefault();
      (event.shiftKey ? candidates.at(-1) ?? panel : candidates[0] ?? panel).focus();
    };

    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      const active = document.activeElement;
      if (active !== document.body && !panel.contains(active)) return;
      queueMicrotask(() => {
        if (document.activeElement !== document.body && !panel.contains(document.activeElement)) return;
        const top = topPanel();
        if (previous?.isConnected && (!top || top.contains(previous))) previous.focus();
        else if (top && top !== panel) top.focus();
      });
    };
  }, [open, panelRef]);
}
