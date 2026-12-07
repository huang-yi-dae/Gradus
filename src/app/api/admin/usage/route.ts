import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { readUsageReport, type UsageGroupBy } from "@/lib/db/queries/usage-logs";

/**
 * 后台用量查询：按时间区间 + 类型 / 来源 / 用户过滤，按天、来源、模型、用户或类型聚合。
 *
 * 只读接口，金额和配额都不在这里改。
 */

export const dynamic = "force-dynamic";

const GROUP_BY: UsageGroupBy[] = ["day", "provider", "model", "user", "kind"];
const headers = { "Cache-Control": "private, no-store" };

/** 日期按东八区算整天：from 取当天 00:00，to 取次日 00:00 作为开区间上界。 */
function dateParam(value: string | null, endOfWindow: boolean): Date | undefined {
  if (!value) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return undefined;
  const start = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00+08:00`);
  if (Number.isNaN(start.getTime())) return undefined;
  return endOfWindow ? new Date(start.getTime() + 24 * 60 * 60 * 1000) : start;
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const params = new URL(request.url).searchParams;
  const groupByRaw = params.get("groupBy") ?? "day";
  const groupBy = GROUP_BY.includes(groupByRaw as UsageGroupBy) ? (groupByRaw as UsageGroupBy) : "day";
  const limit = Number(params.get("limit") ?? 50);

  try {
    const report = await readUsageReport({
      from: dateParam(params.get("from"), false),
      to: dateParam(params.get("to"), true),
      kind: params.get("kind")?.trim() || undefined,
      provider: params.get("provider")?.trim() || undefined,
      userId: params.get("userId")?.trim() || undefined,
      groupBy,
      limit: Number.isFinite(limit) ? limit : 50,
    });
    return NextResponse.json({ ok: true, groupBy, ...report }, { headers });
  } catch {
    return NextResponse.json(
      { error: "无法读取用量数据，请确认数据库迁移 0015 已执行。" },
      { status: 503, headers },
    );
  }
}
