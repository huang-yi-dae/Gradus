import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db/client";
import { memStore } from "@/lib/db/memory-store";
import { updatePlanStep } from "@/lib/db/queries";
import { isPlanId, lockOwnedPlan } from "@/lib/db/queries/task-archive";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; subtaskId: string }> }
) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  // 限流：子任务勾选/顺延为高频操作，给宽松额度（每用户每分钟 120 次）
  const limited = enforceRateLimit(`subtask:update:${auth.user.id}`, 120, 60_000);
  if (limited) return limited;

  const { id, subtaskId } = await params;
  if (!isPlanId(id) || !isPlanId(subtaskId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const change = body.action === "postpone" || body.action === "unpostpone"
    ? { delta: body.action === "unpostpone" ? -1 : 1 }
    : { completed: Boolean(body.completed) };
  const result = await db.transaction(async (tx) => {
    const task = await lockOwnedPlan(tx, id, auth.user.id);
    if (!task) return { status: 404 } as const;
    if (task.archivedAt) return { status: 409 } as const;
    const step = await updatePlanStep(tx, id, subtaskId, change);
    return step ? { status: 200, step } as const : { status: 404 } as const;
  });
  if (result.status === 404) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (result.status === 409) return NextResponse.json({ code: "PLAN_ARCHIVED" }, { status: 409 });

  memStore.subtasks.set(subtaskId, result.step);
  return NextResponse.json("delta" in change ? { ok: true, startDay: result.step.startDay } : { ok: true });
}
