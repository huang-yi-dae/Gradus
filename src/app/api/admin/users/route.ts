import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { configuredAdminEmail } from "@/lib/auth/admin-config";
import { createAccountSchema, firstIssueMessage } from "@/lib/admin/accounts";
import {
  AdminAccountError,
  createAdminAccount,
  listAdminUsers,
} from "@/lib/db/queries/admin-users";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? undefined;
  const includeTemp = url.searchParams.get("includeTemp") === "1";
  const limitRaw = Number(url.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitRaw) ? limitRaw : 50;

  try {
    const users = await listAdminUsers({ q, limit, includeTemp });
    return NextResponse.json({ ok: true, users }, { headers });
  } catch (err) {
    console.error("[admin/users] list failed:", err);
    return NextResponse.json(
      { ok: false, error: "读取账号列表失败，请确认数据库已迁移（bun run db:migrate）" },
      { status: 503, headers },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "请求体不是合法 JSON" }, { status: 400, headers });
  }

  const parsed = createAccountSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssueMessage(parsed.error) },
      { status: 400, headers },
    );
  }

  const adminEmail = configuredAdminEmail();
  const requestedEmail = parsed.data.email?.trim().toLowerCase();
  if (adminEmail && requestedEmail && requestedEmail === adminEmail) {
    return NextResponse.json(
      { ok: false, error: "该邮箱是管理员保留邮箱，请换一个测试邮箱" },
      { status: 400, headers },
    );
  }

  try {
    const user = await createAdminAccount(parsed.data);
    return NextResponse.json({ ok: true, user }, { status: 201, headers });
  } catch (err) {
    if (err instanceof AdminAccountError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 409, headers });
    }
    console.error("[admin/users] create failed:", err);
    return NextResponse.json(
      { ok: false, error: "创建账号失败，请确认数据库已迁移并稍后重试" },
      { status: 503, headers },
    );
  }
}
