import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  buildClearPendingGuestCookie,
  discardGuestAccount,
  guestPendingSummary,
  migrateGuestData,
  readPendingGuestId,
} from "@/lib/auth/guest-migration";

/**
 * GET  /api/user/guest-migration —— 查询是否有待处理的游客账号
 * POST /api/user/guest-migration —— `{ action: "migrate" | "discard" }`
 *
 * 游客 id 只放在 httpOnly cookie 里，客户端拿不到，也无法指定别人的账号。
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const guestId = readPendingGuestId(request);
  const summary = guestId ? await guestPendingSummary(guestId, auth.userId) : null;
  return NextResponse.json(
    { ok: true, pending: summary !== null, summary },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const guestId = readPendingGuestId(request);
  const body = guestId ? await request.json().catch(() => null) : null;
  const action = body?.action === "discard" ? "discard" : "migrate";
  const summary =
    guestId && action === "migrate" ? await migrateGuestData(guestId, auth.userId) : null;
  if (guestId && action === "discard") {
    await discardGuestAccount(guestId, auth.userId);
  }
  const res = NextResponse.json({
    ok: true,
    action: guestId ? action : null,
    pending: false,
    summary,
  });
  if (guestId) res.headers.append("set-cookie", buildClearPendingGuestCookie());
  return res;
}