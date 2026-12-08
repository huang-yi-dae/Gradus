import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { watchaRedirectUri } from "@/lib/auth/watcha-redirect";

/** state cookie 有效期（秒）。观猹扫码/短信登录耗时较长，留足 15 分钟。 */
const WATCHA_OAUTH_STATE_MAX_AGE = 900;

/**
 * GET /api/auth/oauth/watcha
 * 引导用户跳转到观猹（Watcha.cn）OAuth 2.0 授权页面
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.WATCHA_CLIENT_ID?.trim();
  const clientSecret = process.env.WATCHA_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: "观猹 OAuth 尚未配置服务端凭据" },
      { status: 503 }
    );
  }

  const authBaseUrl =
    process.env.WATCHA_AUTH_URL?.trim() || "https://watcha.cn/oauth/authorize";

  // 回调地址固定收敛到正式站点（见 lib/auth/watcha-redirect.ts），
  // 预览部署的 *.vercel.app 域名不会成为 OAuth 回调地址。
  const origin = request.nextUrl.origin || "https://gradus.dpdns.org";
  const redirectUri = watchaRedirectUri(origin);

  // 生成防伪 state
  const state = crypto.randomUUID();
  const isBinding = request.nextUrl.searchParams.get("intent") === "bind";
  if (isBinding) {
    const auth = await requireAuth(request);
    if (!auth.ok) return auth.response;
    if (auth.user.email?.endsWith("@anon.local")) return NextResponse.json({ error: "请先登录账号再绑定观猹" }, { status: 401 });
  }

  const authUrl = new URL(authBaseUrl);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "read email");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl.toString());
  // 设置临时 state cookie 用于回调校验。观猹登录要扫码或收短信，5 分钟常常不够，
  // 过期后回跳会直接判成 state_mismatch，所以放宽到 15 分钟。
  response.cookies.set("watcha_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: WATCHA_OAUTH_STATE_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
  if (isBinding) {
    response.cookies.set("watcha_oauth_intent", "bind", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: WATCHA_OAUTH_STATE_MAX_AGE,
      secure: process.env.NODE_ENV === "production",
    });
  } else {
    response.cookies.delete("watcha_oauth_intent");
  }

  return response;
}
