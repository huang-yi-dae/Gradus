import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db/client";
import { memStore } from "@/lib/db/memory-store";
import { updatePlanStep } from "@/lib/db/queries";
import { isPlanId, lockOwnedPlan } from "@/lib/db/queries/task-archive";
import { and, eq } from "drizzle-orm";
import { subtasks } from "@/lib/db/schema";
import { isTimeFeedback, type TimeFeedback } from "@/lib/time-feedback";
import { isExperience, type Experience } from "@/lib/learning-method";

type StepChange = { delta: number } | { completed: boolean }
  | { patch: { timeFeedback: TimeFeedback } | { experience: Experience }; completedAt: Date };

function parseChange(body: Record<string, unknown>): StepChange | null {
  const { action, feedback, completedAt } = body;
  if (action === "postpone" || action === "unpostpone") return { delta: action === "unpostpone" ? -1 : 1 };
  if (typeof completedAt === "string" && Number.isFinite(Date.parse(completedAt))) {
    if (action === "timeFeedback" && isTimeFeedback(feedback))
      return { patch: { timeFeedback: feedback }, completedAt: new Date(completedAt) };
    if (action === "experience" && isExperience(feedback))
      return { patch: { experience: feedback }, completedAt: new Date(completedAt) };
  }
  return action === undefined && typeof body.completed === "boolean" ? { completed: body.completed } : null;
}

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

  const change = parseChange(body);
  if (!change) return NextResponse.json({ error: "无效的子任务操作" }, { status: 400 });
  const result = await db.transaction(async (tx) => {
    const task = await lockOwnedPlan(tx, id, auth.user.id);
    if (!task) return { status: 404 } as const;
    if (task.archivedAt) return { status: 409 } as const;
    if ("patch" in change) {
      // 只接受当前这一次打卡，撤销后再完成也不能沿用旧提示。
      const [step] = await tx.update(subtasks).set(change.patch)
        .where(and(eq(subtasks.id, subtaskId), eq(subtasks.taskId, id), eq(subtasks.completed, true),
          eq(subtasks.completedAt, change.completedAt))).returning();
      return step ? { status: 200, step } as const : { status: 409, stale: true } as const;
    }
    const step = await updatePlanStep(tx, id, subtaskId, change);
    return step ? { status: 200, step } as const : { status: 404 } as const;
  });
  if (result.status === 404) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (result.status === 409) return NextResponse.json({ code: "stale" in result ? "COMPLETION_CHANGED" : "PLAN_ARCHIVED" }, { status: 409 });

  memStore.subtasks.set(subtaskId, result.step);
  if ("delta" in change) return NextResponse.json({ ok: true, startDay: result.step.startDay });
  return NextResponse.json({ ok: true, completedAt: result.step.completedAt, timeFeedback: result.step.timeFeedback,
    experience: result.step.experience });
}
