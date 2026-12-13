import { apiFetch } from "@/lib/api/result";
import type { learningSummary } from "@/lib/learning-preferences";

export type PreferenceView = { enabled: boolean; summary: ReturnType<typeof learningSummary>; hints: string[] };
const endpoint = "/api/user/learning-preferences";

export function previewLearningPreferences(signal: AbortSignal) {
  return apiFetch<PreferenceView>(endpoint, { signal, cache: "no-store" });
}

export function setLearningPreferences(enabled: boolean) {
  return apiFetch<{ enabled: boolean }>(endpoint, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }),
  });
}
