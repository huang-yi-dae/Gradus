import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isPlanId, setPlanArchived } from "@/lib/db/queries/task-archive";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const userId = auth.user.id;
  const limited = enforceRateLimit(`tasks:archive:${userId}`, 60, 60_000);
  if (limited) return limited;

  const { id } = await params;
  if (!isPlanId(id)) return NextResponse.json({ code: "PLAN_NOT_FOUND" }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (typeof body?.archived !== "boolean") {
    return NextResponse.json({ code: "INVALID_ARCHIVE_REQUEST" }, { status: 400 });
  }

  try {
    const result = await setPlanArchived(userId, id, body.archived);
    switch (result.kind) {
      case "not_found":
        return NextResponse.json({ code: "PLAN_NOT_FOUND" }, { status: 404 });
      case "incomplete":
        return NextResponse.json({ code: "PLAN_INCOMPLETE" }, { status: 409 });
      case "limit":
        return NextResponse.json({ code: "TASK_LIMIT_REACHED", current: result.current, limit: result.limit }, { status: 403 });
      case "ok":
        return NextResponse.json({ archivedAt: result.archivedAt });
    }
  } catch (err) {
    console.error("[api/tasks/archive] Failed to change archive state", err);
    return NextResponse.json({ code: "PLAN_ARCHIVE_FAILED" }, { status: 500 });
  }
}
