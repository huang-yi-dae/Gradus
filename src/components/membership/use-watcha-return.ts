"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchWatchaAccess, type WatchaAccessView } from "@/lib/api/commerce";
import { auth, useSessionUser } from "@/lib/auth-shim";
import type { ProductSku } from "@/lib/commerce/catalog";
import { readPendingWatchaPurchase, type PendingWatchaPurchase } from "@/lib/commerce/pending-purchase";
import { deriveWatchaReturnState } from "@/lib/commerce/watcha-return-state";

const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = 36;

interface CheckResult {
  pending: PendingWatchaPurchase | null;
  access: WatchaAccessView | null;
  error: string;
  polls: number;
}

export function useWatchaReturn(sku: ProductSku) {
  const userId = useSessionUser((s) => s.auth.user?.id);
  const scope = JSON.stringify([userId, sku]);
  const [result, setResult] = useState<(CheckResult & { scope: string }) | null>(null);
  const [busyScope, setBusyScope] = useState<string | null>(null);
  const inFlight = useRef<{ scope: string } | null>(null);
  const current = result?.scope === scope ? result : null;
  const polls = current?.polls ?? 0;
  const checking = busyScope === scope;
  const state = deriveWatchaReturnState(current?.access ?? null, current?.error ?? "", current?.pending ?? null);

  const check = useCallback(async (previousPolls: number) => {
    if (!userId || auth.user?.id !== userId || inFlight.current?.scope === scope) return;
    const token = { scope };
    inFlight.current = token;
    setBusyScope(scope);
    const readIntent = () => {
      const pending = readPendingWatchaPurchase(userId);
      return pending?.sku === sku ? pending : null;
    };
    const pending = readIntent();
    let access: WatchaAccessView | null = null;
    let error = "";
    try {
      access = await fetchWatchaAccess(sku);
    } catch {
      error = "暂时无法查询权益，请稍后再试。";
    } finally {
      if (inFlight.current === token) {
        inFlight.current = null;
        setBusyScope(null);
        if (auth.user?.id === userId && readIntent()?.intentId === pending?.intentId) {
          setResult({ scope, pending, access, error, polls: previousPolls + 1 });
        }
      }
    }
  }, [scope, sku, userId]);

  useEffect(() => () => { inFlight.current = null; }, [scope]);

  useEffect(() => {
    if (!userId || checking || polls >= MAX_POLLS || state === "available"
      || (polls > 0 && !current?.pending)) return;
    const timer = setTimeout(() => { void check(polls); }, polls === 0 ? 0 : POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [check, checking, current?.pending, polls, state, userId]);

  return {
    state, checking, timedOut: state === "pending" && polls >= MAX_POLLS,
    error: current?.error, remaining: current?.access?.remaining,
    refresh: () => { void check(0); },
  };
}
