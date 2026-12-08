import { NextRequest, NextResponse } from "next/server";
import { getUserByEmailLowerFromDatabase as getUserByEmailLower, getUserByIdFromDatabase } from "@/lib/db/queries";
import { verifyPassword } from "@/lib/auth/password";
import { loginConfiguredAdmin } from "@/lib/auth/admin-login";
import { adminConfigFingerprint, configuredAdminEmail, isManagedAdminAccount } from "@/lib/auth/admin-config";
import { isAdminUser } from "@/lib/auth/admin";
import { accountErrorResponse } from "@/lib/auth/account-error";
import { signSession, verifySession } from "@/lib/auth/jwt";
import { checkRateLimit, getClientIp } from "@/lib/auth/ratelimit";
import { buildSetSessionCookie, readSessionCookieFromRequest } from "@/lib/auth/cookie";
import { isTempAccount } from "@/lib/auth/temp-account";
import {
  buildSetPendingGuestCookie,
  settleGuestAfterAuth,
} from "@/lib/auth/guest-migration";

/**
 * POST /api/auth/login
 *
 * Body: `{ email: string, password: string }`
 *
 * 行为：
 *   - 受 60s/5 次/IP 限流。
 *   - 小写 email 查 users → bcrypt compare → 不匹配返回 401。
 *   - 签 JWT → Set-Cookie → 返回 user。
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") ?? "";

  const rl = await checkRateLimit(ip, "login", { ua });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "操作过于频繁，请稍后再试" },
      { status: 429 },
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }

  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!rawEmail || !password) {
    return NextResponse.json(
      { error: "邮箱和密码不能为空" },
      { status: 400 },
    );
  }

  const emailLower = rawEmail.toLowerCase();
  let user;

  const adminEmail = configuredAdminEmail();
  if (adminEmail && emailLower === adminEmail) {
    try { user = await loginConfiguredAdmin(password); }
    catch (error) { return accountErrorResponse(error); }
  } else {
    user = await getUserByEmailLower(emailLower);
    if (user && isManagedAdminAccount(user)) {
      return NextResponse.json({ error: "邮箱或密码不正确" }, { status: 401 });
    }
  }

  // 始终执行一次 hash verify，让相同输入的耗时一致 —— 避免攻击者通过响应
  // 时间差异判断"邮箱是否存在"。
  let passwordOk = false;
  if (user && user.passwordHash) {
    passwordOk = await verifyPassword(password, user.passwordHash);
  } else if (!user) {
    // 不存在的邮箱 —— 仍跑一次假 verify 维持时间平衡
    await verifyPassword(password, "$2a$10$invalidsaltinvalidsaltinvalidsaltinvalidsalt");
  }

  if (!user || !passwordOk) {
    return NextResponse.json(
      { error: "邮箱或密码不正确" },
      { status: 401 },
    );
  }

  // 被封禁的账号即使密码正确也不签发会话；文案不暴露封禁细节以外的内部字段。
  if (user.status === "banned" && !isAdminUser(user)) {
    return NextResponse.json(
      {
        error: user.bannedReason
          ? `账号已被停用：${user.bannedReason}`
          : "账号已被停用，请联系管理员",
      },
      { status: 403 },
    );
  }

  const token = await signSession({
    sub: user.id,
    name: user.name ?? "",
    email: user.email ?? emailLower,
    version: user.sessionVersion,
    adminConfig: emailLower === adminEmail ? adminConfigFingerprint(user.id) : undefined,
  });

  // 游客直接登录旧账号时，先把游客账号挂起，由用户确认是否迁移数据。
  const currentToken = readSessionCookieFromRequest(request);
  const current = currentToken ? await verifySession(currentToken) : null;
  let pendingGuestId: string | null = null;
  if (current && current.sub !== user.id) {
    const guest = await getUserByIdFromDatabase(current.sub);
    if (guest && isTempAccount(guest) && await settleGuestAfterAuth(guest.id, user.id)) {
      pendingGuestId = guest.id;
    }
  }

  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    guestPending: pendingGuestId !== null,
  });
  res.headers.append("set-cookie", buildSetSessionCookie(token));
  if (pendingGuestId) {
    res.headers.append("set-cookie", buildSetPendingGuestCookie(pendingGuestId));
  }
  return res;
}

export function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
