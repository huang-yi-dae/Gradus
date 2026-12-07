import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { isManagedAdminAccount } from "@/lib/auth/admin-config";
import { buildSetSessionCookie } from "@/lib/auth/cookie";
import { signSession } from "@/lib/auth/jwt";
import { getAdminUserOverview, getGuestSessionTarget } from "@/lib/db/queries/admin-users";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

type RouteContext = { params: Promise<{ id: string }> };

/**
 * 以访客临时账号的身份签发一次会话。
 *
 * 临时账号没有密码，只能靠 cookie 进入；后台创建出来之后要能实际走一遍访客体验，
 * 所以这里允许管理员切换过去。只对「无密码 + temp/anon 邮箱」的账号开放，
 * 系统管理员账号与普通注册账号都不在范围内。
 */
export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (id === auth.userId) {
    return NextResponse.json(
      { ok: false, error: "当前已经是这个账号" },
      { status: 400, headers },
    );
  }

  const target = await getGuestSessionTarget(id).catch(() => null);
  if (!target) {
    return NextResponse.json({ ok: false, error: "账号不存在" }, { status: 404, headers });
  }

  const overview = await getAdminUserOverview(id).catch(() => null);
  if (overview && isManagedAdminAccount({ id: overview.user.id, email: overview.user.email })) {
    return NextResponse.json(
      { ok: false, error: "系统管理员账号不支持切换" },
      { status: 400, headers },
    );
  }
  if (!target.isGuest) {
    return NextResponse.json(
      { ok: false, error: "只有访客临时账号可以切换身份" },
      { status: 400, headers },
    );
  }

  const token = await signSession({
    sub: target.id,
    name: target.name ?? "访客",
    email: target.email ?? "",
    version: target.sessionVersion,
  });

  const response = NextResponse.json(
    { ok: true, message: "已切换到访客身份", redirect: "/app" },
    { headers },
  );
  response.headers.append("set-cookie", buildSetSessionCookie(token));
  return response;
}
