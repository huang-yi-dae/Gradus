import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  getTaskById,
  getSubtasksByTask,
  deleteTask,
  updateUnarchivedPlan,
} from "@/lib/db/queries";
import { checkTaskOpQuota, incrementTaskOpUsage } from "@/lib/membership/quota";
import { parseTaskTags } from "@/lib/task-tags";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const [task, subtasks] = await Promise.all([getTaskById(id), getSubtasksByTask(id)]);
  if (!task || task.userId !== auth.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ...task, subtasks });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  // 限流：写操作防刷（每用户每分钟最多 60 次）
  const limited = enforceRateLimit(`tasks:update:${auth.user.id}`, 60, 60_000);
  if (limited) return limited;

  const { id } = await params;
  const task = await getTaskById(id);
  if (!task || task.userId !== auth.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  // 白名单校验：只接受已知合法状态，拒绝任意字符串写入
  const ALLOWED_STATUS = ["active", "done"] as const;
  if (typeof body.status === "string") {
    if (!ALLOWED_STATUS.includes(body.status as (typeof ALLOWED_STATUS)[number])) {
      return NextResponse.json({ error: "invalid status" }, { status: 400 });
    }
  }

  const status = typeof body.status === "string" ? body.status : undefined;
  const tags = "tags" in body ? parseTaskTags(body.tags) : undefined;
  if (status === undefined && tags === undefined) return NextResponse.json({ ok: true });

  const updated = await updateUnarchivedPlan(id, auth.user.id, {
    status,
    tags: tags === undefined ? undefined : JSON.stringify(tags),
  });
  if (!updated) return NextResponse.json({ code: "PLAN_UNAVAILABLE_FOR_EDIT" }, { status: 409 });
  return NextResponse.json({ ok: true, tags });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  // 限流：删除防刷（每用户每分钟最多 60 次）
  const limited = enforceRateLimit(`tasks:delete:${auth.user.id}`, 60, 60_000);
  if (limited) return limited;

  const { id } = await params;
  const task = await getTaskById(id);
  if (!task || task.userId !== auth.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // 每日「新建+删除」任务操作次数上限校验（普通用户每日限 5 次）
  const taskOpQuota = await checkTaskOpQuota(auth.user.id, "delete");
  if (!taskOpQuota.allowed) {
    return NextResponse.json(
      {
        error: taskOpQuota.reason || "今日新建与删除任务操作已达上限",
        code: "TASK_OP_LIMIT_REACHED",
        current: taskOpQuota.current,
        limit: taskOpQuota.limit,
        tier: taskOpQuota.tier,
      },
      { status: 403 }
    );
  }

  await deleteTask(id);
  await incrementTaskOpUsage(auth.user.id);
  return NextResponse.json({ ok: true });
}
