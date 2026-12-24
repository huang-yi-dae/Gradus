import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getUserStatsByUser } from "@/lib/db/queries/user-stats";

/**
 * GET /api/user/stats
 * 返回用户学习统计：连续天数、今日完成数、本周完成数、历史累计、活跃任务数
 * （统一按东八区 24:00 / 次日 00:00 换日计算）
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const stats = await getUserStatsByUser(auth.user.id);
  return NextResponse.json(stats);
}
