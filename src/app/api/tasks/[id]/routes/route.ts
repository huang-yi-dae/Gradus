import { NextResponse, type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isPlanId } from "@/lib/db/queries/task-archive";
import { routeHistory } from "@/lib/resources/route-execution";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  try {
    const history = isPlanId(id) ? await routeHistory(auth.userId, id) : null;
    if (!history) return NextResponse.json({ error: "找不到该计划" }, { status: 404, headers });
    return NextResponse.json(history, { headers });
  } catch {
    return NextResponse.json({ error: "暂时无法读取路线记录" }, { status: 503, headers });
  }
}
