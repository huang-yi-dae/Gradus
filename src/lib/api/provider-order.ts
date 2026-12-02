"use client";

import type { ProviderOrderUpdate, ProviderOrderView } from "@/lib/provider-order";
import { apiFetch, unwrap } from "./result";

const URL = "/api/admin/providers";

export async function fetchProviderOrder(signal: AbortSignal) {
  return unwrap(await apiFetch<ProviderOrderView>(URL, { signal, cache: "no-store" }));
}

export async function saveProviderOrder(update: ProviderOrderUpdate) {
  return unwrap(await apiFetch<ProviderOrderView>(URL, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(update),
  }));
}
