import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { getUserByIdFromDatabase as getUserById } from "@/lib/db/queries";
import { signSession, verifySession } from "@/lib/auth/jwt";
import { readSessionCookieFromRequest } from "@/lib/auth/cookie";
import { oauthRedirect } from "@/lib/auth/oauth-response";
import { sessionMatchesUser } from "@/lib/auth/session-version";
import { adminConfigFingerprint, isManagedAdminAccount } from "@/lib/auth/admin-config";
import { isAdminUser } from "@/lib/auth/admin";
import { syncConfiguredAdmin } from "@/lib/auth/admin-login";
import { watchaRedirectUri } from "@/lib/auth/watcha-redirect";
import {
  buildSetPendingGuestCookie,
  settleGuestAfterAuth,
} from "@/lib/auth/guest-migration";

class WatchaBindingConflictError extends Error {}
class WatchaSessionExpiredError extends Error {}

/**
 * GET /api/auth/oauth/watcha/callback
 * 处理观猹（Watcha.cn）OAuth 2.0 回调
 */
export async function GET(request: NextRequest) {
  const requestOrigin = request.nextUrl.origin || "https://gradus.dpdns.org";
  const redirectUri = watchaRedirectUri(requestOrigin);
  const origin = new URL(redirectUri).origin;
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  if (error) {
    console.error("[Watcha OAuth] Error from provider:", error, errorDescription);
    return oauthError(origin, errorDescription || error);
  }

  if (!code) {
    return oauthError(origin, "missing_authorization_code");
  }

  // 校验 state 防 CSRF
  const savedState = request.cookies.get("watcha_oauth_state")?.value;
  if (!savedState || !state || savedState !== state) {
    // 区分「没带 cookie」和「带了但值不一致」：前者多为换了浏览器、
    // 在 *.vercel.app 预览域名发起、或超过 state 有效期。
    console.error("[Watcha OAuth] State mismatch:", {
      host: request.nextUrl.host,
      hasCookie: Boolean(savedState),
      hasState: Boolean(state),
    });
    return oauthError(origin, "state_mismatch");
  }

  const clientId = process.env.WATCHA_CLIENT_ID?.trim();
  const clientSecret = process.env.WATCHA_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return oauthError(origin, "watcha_oauth_not_configured");
  }

  const tokenUrl =
    process.env.WATCHA_TOKEN_URL?.trim() || "https://watcha.cn/oauth/api/token";
  const userinfoUrl =
    process.env.WATCHA_USERINFO_URL?.trim() || "https://watcha.cn/oauth/api/userinfo";

  try {
    // 1. 用 code 换取 access_token
    const tokenRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      token_type?: string;
      openid?: string;
      error?: string;
      error_description?: string;
      message?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("[Watcha OAuth] Token exchange failed:", tokenData);
      // 观猹把可读原因放在 error_description（例如「Token 生成失败: invalid authorize code」），
      // 以前只取 message/error，用户端只能看到 invalid_grant 这类代码。
      return oauthError(
        origin,
        tokenData.error_description ||
          tokenData.message ||
          tokenData.error ||
          "token_exchange_failed"
      );
    }

    const accessToken = tokenData.access_token;
    const openId = tokenData.openid;

    // 2. 获取观猹用户信息
    const userRes = await fetch(userinfoUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const userInfoResponse = (await userRes.json().catch(() => ({}))) as {
      data?: {
        user_id?: string | number;
        nickname?: string;
        email?: string;
        avatar_url?: string;
      };
    };
    if (!userRes.ok) {
      console.error("[Watcha OAuth] User info request failed:", userInfoResponse);
      return oauthError(origin, "watcha_userinfo_failed");
    }
    const userInfo = userInfoResponse.data;

    const watchaUid = userInfo?.user_id || openId;
    if (!watchaUid) {
      return oauthError(origin, "unable_to_get_watcha_user_id");
    }

    const watchaName =
      userInfo?.nickname || `观猹用户_${String(watchaUid).slice(0, 6)}`;
    const watchaEmail = userInfo?.email?.trim() || "";
    const watchaAvatar = userInfo?.avatar_url || null;

    // 3. 检查当前会话是不是临时访客账号：游客数据不在这里合并，
    //    登录后交给用户确认是否迁移（见 lib/auth/guest-migration.ts）。
    const cookieToken = readSessionCookieFromRequest(request);
    const decoded = cookieToken ? await verifySession(cookieToken) : null;
    if (request.cookies.get("watcha_oauth_intent")?.value === "bind" && !decoded) {
      return oauthError(origin, "session_expired");
    }
    let tempUserId: string | null = null;
    let bindingUser: Awaited<ReturnType<typeof getUserById>> | null = null;
    if (decoded) {
      const cookieUser = await getUserById(decoded.sub);
      if (request.cookies.get("watcha_oauth_intent")?.value === "bind" && (!cookieUser || !sessionMatchesUser(cookieUser, decoded))) {
        return oauthError(origin, "session_expired");
      }
      if (
        cookieUser &&
        cookieUser.passwordHash === "" &&
        cookieUser.email?.endsWith("@anon.local")
      ) {
        tempUserId = cookieUser.id;
      }
      if (request.cookies.get("watcha_oauth_intent")?.value === "bind" && cookieUser && !tempUserId) {
        bindingUser = cookieUser;
      }
    }

    // 4. 以观猹稳定 ID 为首选完成绑定或创建账号。只有这一步成功后才会
    //    签发本站会话，避免 "观猹已授权但本站未登录"。
    let finalUser = await db.transaction(async (tx) => {
      if (bindingUser) {
        const [lockedUser] = await tx.select().from(users).where(eq(users.id, bindingUser.id)).for("update");
        if (!lockedUser || !decoded || !sessionMatchesUser(lockedUser, decoded)) {
          throw new WatchaSessionExpiredError();
        }
        bindingUser = lockedUser;
      }
      const byOpenId = await tx
        .select()
        .from(users)
        .where(eq(users.watchaOpenId, String(watchaUid)))
        .limit(1);
      const existingUser = byOpenId[0];

      if (bindingUser) {
        if (existingUser && existingUser.id !== bindingUser.id) {
          throw new WatchaBindingConflictError();
        }
        if (!existingUser) {
          await tx.update(users)
            .set({ watchaOpenId: String(watchaUid), updatedAt: new Date() })
            .where(eq(users.id, bindingUser.id));
        }
        return {
          id: bindingUser.id,
          email: bindingUser.email || watchaEmail,
          name: bindingUser.name || watchaName,
          version: bindingUser.sessionVersion,
        };
      }

      if (existingUser) {
        return {
          id: existingUser.id,
          email: existingUser.email || watchaEmail,
          name: existingUser.name || watchaName,
          version: existingUser.sessionVersion,
        };
      }

      const id = crypto.randomUUID();
      // Existing email accounts can only be linked after password verification.
      // Provider email alone does not prove ownership of a local account.
      const email = `watcha_${crypto.randomUUID()}@watcha.user`;
      await tx.insert(users).values({
        id,
        email,
        emailLower: email.toLowerCase(),
        name: watchaName,
        passwordHash: "",
        avatarUrl: watchaAvatar,
        watchaOpenId: String(watchaUid),
      });

      return { id, email, name: watchaName, version: 0 };
    });

    let adminConfig: string | undefined;
    if (isManagedAdminAccount(finalUser)) {
      const admin = await syncConfiguredAdmin(finalUser.id);
      finalUser = { id: admin.id, email: admin.email ?? "", name: admin.name ?? "", version: admin.sessionVersion };
      adminConfig = adminConfigFingerprint(admin.id);
    }
    // 5. 签发与普通登录相同的本站 JWT 会话 Cookie。
    const sessionToken = await signSession({
      sub: finalUser.id,
      name: finalUser.name,
      email: finalUser.email,
      version: finalUser.version,
      adminConfig,
    });

    // 6. 管理员直接落到后台，普通账号回到家页；游客数据留给用户确认是否迁移。
    const guestPending =
      tempUserId && tempUserId !== finalUser.id
        ? await settleGuestAfterAuth(tempUserId, finalUser.id)
        : false;
    const target = new URL(`${isAdminUser(finalUser) ? "/admin" : "/"}?auth_success=1`, origin);
    if (guestPending) target.searchParams.set("guest_pending", "1");
    const response = oauthRedirect(target, sessionToken);
    if (guestPending && tempUserId) {
      response.headers.append("set-cookie", buildSetPendingGuestCookie(tempUserId));
    }
    return response;
  } catch (err) {
    console.error("[Watcha OAuth] Callback error:", err);
    return oauthError(
      origin,
      err instanceof WatchaBindingConflictError
        ? "watcha_account_already_bound"
        : err instanceof WatchaSessionExpiredError ? "session_expired"
        : "oauth_callback_failed"
    );
  }
}

function oauthError(origin: string, error: string): NextResponse {
  return oauthRedirect(
    new URL(`/?auth_error=${encodeURIComponent(error)}`, origin)
  );
}
