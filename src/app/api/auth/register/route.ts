import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { getUserByEmailLower, getUserById } from "@/lib/db/queries";
import { hashPassword } from "@/lib/auth/password";
import { signSession, verifySession } from "@/lib/auth/jwt";
import { checkRateLimit, getClientIp } from "@/lib/auth/ratelimit";
import {
  buildSetSessionCookie,
  readSessionCookieFromRequest,
} from "@/lib/auth/cookie";
import { isTempAccount } from "@/lib/auth/temp-account";
import {
  buildSetPendingGuestCookie,
  settleGuestAfterAuth,
} from "@/lib/auth/guest-migration";
import { verifyEmailCode } from "@/lib/email/verification";
import { isRealEmailConfigured } from "@/lib/email/mailer";
import { isReservedAdminEmail } from "@/lib/auth/reserved-identity";

/**
 * POST /api/auth/register
 *
 * Body: `{ name: string, email: string, password: string, code?: string }`
 *
 * 行为：
 *   - 受 60s/5 次/IP 限流。
 *   - 若配置了 QQ 邮箱/SMTP 发信服务或提供了 code，校验 6 位邮箱验证码。
 *   - email trim + 小写归一写入 `email` 与 `emailLower`，任一列 UNIQUE
 *     冲突返回 409。
 *   - bcrypt hash → 插 users 行。
 *   - 当前会话若是临时访客账号，**不自动迁移**：返回 `guestPending`，由前端
 *     询问用户是否把游客任务迁到新账号（见 lib/auth/guest-migration.ts）。
 *   - 签 JWT → Set-Cookie → 返回 user。
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") ?? "";

  // 限流必须在最前面 —— 否则恶意脚本会绕过整个流程
  const rl = await checkRateLimit(ip, "register", { ua });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "操作过于频繁，请稍后再试" },
      { status: 429 },
    );
  }

  // 1) 解析 body
  let body: { name?: unknown; email?: unknown; password?: unknown; code?: unknown; verificationCode?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const code =
    typeof body.code === "string"
      ? body.code.trim()
      : typeof body.verificationCode === "string"
      ? body.verificationCode.trim()
      : "";

  if (!name) {
    return NextResponse.json({ error: "姓名不能为空" }, { status: 400 });
  }
  if (!rawEmail) {
    return NextResponse.json({ error: "邮箱不能为空" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "密码至少 6 个字符" }, { status: 400 });
  }
  if (password.length > 200) {
    return NextResponse.json({ error: "密码过长" }, { status: 400 });
  }

  // 管理员由配置密码登录入口初始化，公开注册不能授予管理员身份。
  if (isReservedAdminEmail(rawEmail)) {
    return NextResponse.json({ error: "该邮箱不支持公开注册，请使用管理员登录" }, { status: 403 });
  }

  // 校验验证码（若配置了 QQ邮箱/SMTP 发信服务 或 输入了验证码）
  const emailServiceConfigured = isRealEmailConfigured();
  if (emailServiceConfigured || code) {
    if (!code) {
      return NextResponse.json({ error: "请输入 6 位邮箱验证码" }, { status: 400 });
    }
    const verifyResult = await verifyEmailCode(rawEmail, code);
    if (!verifyResult.ok) {
      return NextResponse.json(
        { error: verifyResult.error || "验证码校验失败" },
        { status: 400 }
      );
    }
  }

  const emailLower = rawEmail.toLowerCase();

  // 2) 查重（emailLower 唯一性）
  const existing = await getUserByEmailLower(emailLower);
  if (existing) {
    return NextResponse.json(
      { error: "该邮箱已被注册" },
      { status: 409 },
    );
  }

  // 3) 检测 cookie：当前是否是临时访客账号？
  const cookieToken = readSessionCookieFromRequest(request);
  const decoded = cookieToken ? await verifySession(cookieToken) : null;
  let guestUserId: string | null = null;
  if (decoded) {
    const cookieUser = await getUserById(decoded.sub);
    if (cookieUser && isTempAccount(cookieUser)) {
      guestUserId = cookieUser.id;
    }
  }

  const newUserId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  try {
    // 4) 插新用户（游客数据留到用户确认后再迁移）
    await db.insert(users).values({
      id: newUserId,
      email: rawEmail,
      emailLower,
      name,
      passwordHash,
      avatarUrl: null,
    });
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    // 23505 = unique_violation。理论上 2) 已经查重，但并发场景仍可能撞。
    if (e?.code === "23505") {
      return NextResponse.json(
        { error: "该邮箱已被注册" },
        { status: 409 },
      );
    }
    console.error("[auth] register transaction failed:", err);
    const message =
      (err instanceof Error ? err.message : String(err)) || "注册失败，请稍后再试";
    return NextResponse.json(
      { error: "注册失败，请稍后再试", detail: message },
      { status: 500 },
    );
  }

  // 5) 签 JWT + Set-Cookie
  const token = await signSession({
    sub: newUserId,
    name,
    email: rawEmail,
  });

  // 6) 游客账号有数据就留着等用户决定，没数据直接清掉。
  const guestPending = guestUserId ? await settleGuestAfterAuth(guestUserId, newUserId) : false;

  const res = NextResponse.json({
    ok: true,
    user: { id: newUserId, name, email: rawEmail },
    guestPending,
  });
  res.headers.append("set-cookie", buildSetSessionCookie(token));
  if (guestPending && guestUserId) {
    res.headers.append("set-cookie", buildSetPendingGuestCookie(guestUserId));
  }
  return res;
}

// 给可能的 GET 探测返回 405（中间件 matcher 已排除此路径，但兜底）
export function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
