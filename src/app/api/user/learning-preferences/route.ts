import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { readLearningSummary } from "@/lib/db/queries/learning-preferences";
import { learningHints } from "@/lib/learning-preferences";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  try {
    const summary = await readLearningSummary(auth.userId);
    return NextResponse.json({ summary, hints: learningHints(summary), enabled: auth.user.useLearningHistory }, { headers });
  } catch {
    return NextResponse.json({ error: "暂时无法读取学习记录。" }, { status: 503, headers });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null);
  if (typeof body?.enabled !== "boolean") {
    return NextResponse.json({ error: "请指定是否参考学习记录。" }, { status: 400, headers });
  }
  try {
    const [result] = await db.update(users).set({ useLearningHistory: body.enabled, updatedAt: new Date() })
      .where(eq(users.id, auth.userId)).returning({ enabled: users.useLearningHistory });
    if (!result) return NextResponse.json({ error: "账号不存在。" }, { status: 404, headers });
    return NextResponse.json(result, { headers });
  } catch {
    return NextResponse.json({ error: "保存失败，请重试。" }, { status: 503, headers });
  }
}
