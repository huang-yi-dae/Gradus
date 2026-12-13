import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { enforceRateLimit } from "@/lib/rate-limit";
import { decideCourse, reviewQueue } from "@/lib/resources/course-reviews";
import { reviewSchema } from "@/lib/resources/course-review-policy";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await reviewQueue(), { headers });
  } catch {
    return NextResponse.json({ error: "暂时无法读取审核列表，请检查迁移 0020。" }, { status: 503, headers });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const limited = enforceRateLimit(`course-review:${auth.userId}`, 30, 60_000);
  if (limited) return limited;
  const input = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "请检查公开课程网址、名称和关键词。" }, { status: 400, headers });
  try {
    const result = await decideCourse(input.data);
    if (result === "conflict") {
      return NextResponse.json({ error: "审核状态或候选条件已变化，请刷新列表。" }, { status: 409, headers });
    }
    if (result === "unavailable") {
      return NextResponse.json({ error: "未能确认原址课程开放，暂不收录。" }, { status: 422, headers });
    }
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return NextResponse.json({ error: "暂时无法保存，请刷新列表后重试。" }, { status: 503, headers });
  }
}
