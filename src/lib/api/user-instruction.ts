"use client";

import { apiFetch, unwrap } from "./result";

export interface UserInstructionView {
  useLearningHistory: boolean;
  instruction: string;
  updatedAt: string;
}

export async function fetchUserInstruction(signal: AbortSignal) {
  return unwrap(await apiFetch<UserInstructionView>("/api/user/instruction", { signal }));
}

export async function saveUserInstruction(instruction: string, signal: AbortSignal) {
  return unwrap(await apiFetch<UserInstructionView>("/api/user/instruction", {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ instruction }), signal,
  }));
}
