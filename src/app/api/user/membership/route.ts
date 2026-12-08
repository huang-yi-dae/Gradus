import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getUserQuotaSummary, isTempUser } from "@/lib/membership/quota";
import { TIER_CONFIGS } from "@/lib/membership/tiers";
import { getUserRedemptionHistory } from "@/lib/db/queries/membership";
import { getCommerceSummary } from "@/lib/commerce/summary";
import {
  readMembershipSnapshot,
  writeMembershipSnapshot,
} from "@/lib/membership/snapshot-cache";

interface MembershipPayload {
  ok: true;
  user: { id: string; name: string | null; email: string | null };
  membership: Awaited<ReturnType<typeof getUserQuotaSummary>>;
  tiers: typeof TIER_CONFIGS;
  history: Awaited<ReturnType<typeof getUserRedemptionHistory>>;
  commerce: Awaited<ReturnType<typeof getCommerceSummary>>;
}

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;
  const authMs = Date.now() - startedAt;

  // 付款轮询、兑换成功后带 fresh=1 进来，必须拿到刚发生的余额
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";

  const cached = fresh ? undefined : readMembershipSnapshot<MembershipPayload>(auth.user.id);
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        "Cache-Control": "private, no-store",
        "x-membership-cache": "hit",
        "Server-Timing": `auth;dur=${authMs}, data;dur=0`,
      },
    });
  }

  const dataStartedAt = Date.now();
  // 四组读取互不依赖，并排发出：配额、兑换记录、本地余额、第三方余额
  const [quota, history, commerce] = await Promise.all([
    getUserQuotaSummary(auth.user.id, auth.user),
    getUserRedemptionHistory(auth.user.id),
    getCommerceSummary(auth.user.id, !isTempUser(auth.user), { fresh }),
  ]);
  const dataMs = Date.now() - dataStartedAt;

  const payload: MembershipPayload = {
    ok: true,
    user: {
      id: auth.user.id,
      name: auth.user.name,
      email: auth.user.email,
    },
    membership: quota,
    tiers: TIER_CONFIGS,
    history,
    commerce,
  };
  if (!fresh) writeMembershipSnapshot(auth.user.id, payload);

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "private, no-store",
      "x-membership-cache": "miss",
      "Server-Timing": `auth;dur=${authMs}, data;dur=${dataMs}`,
    },
  });
}
