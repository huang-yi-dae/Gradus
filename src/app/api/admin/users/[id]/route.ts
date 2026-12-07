import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { isManagedAdminAccount } from "@/lib/auth/admin-config";
import { accountActionSchema, firstIssueMessage } from "@/lib/admin/accounts";
import {
  AdminAccountError,
  deleteAdminAccount,
  getAdminUserOverview,
  grantUserCredits,
  resetUserPassword,
  setUserMembership,
  setUserStatus,
} from "@/lib/db/queries/admin-users";
import { readUsageReport } from "@/lib/db/queries/usage-logs";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const overview = await getAdminUserOverview(id);
    if (!overview) {
      return NextResponse.json({ ok: false, error: "账号不存在" }, { status: 404, headers });
    }

    const report = await readUsageReport({ userId: id, limit: 10 }).catch(() => null);

    return NextResponse.json(
      {
        ok: true,
        ...overview,
        usage: report
          ? { totals: report.totals, recent: report.rows }
          : { totals: null, recent: [] },
      },
      { headers },
    );
  } catch (err) {
    console.error("[admin/users/:id] read failed:", err);
    return NextResponse.json(
      { ok: false, error: "读取账号详情失败，请确认数据库已迁移" },
      { status: 503, headers },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  if (id === auth.userId) {
    return NextResponse.json(
      { ok: false, error: "不能在这里修改自己的管理员账号" },
      { status: 400, headers },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "请求体不是合法 JSON" }, { status: 400, headers });
  }

  const parsed = accountActionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssueMessage(parsed.error) },
      { status: 400, headers },
    );
  }

  const overview = await getAdminUserOverview(id).catch(() => null);
  if (!overview) {
    return NextResponse.json({ ok: false, error: "账号不存在" }, { status: 404, headers });
  }
  if (isManagedAdminAccount({ id: overview.user.id, email: overview.user.email })) {
    return NextResponse.json(
      { ok: false, error: "系统管理员账号受环境变量管理，不在此处操作" },
      { status: 400, headers },
    );
  }

  try {
    const action = parsed.data;
    switch (action.action) {
      case "reset_password":
        await resetUserPassword(id, action.password);
        return NextResponse.json({ ok: true, message: "密码已重置，旧会话已失效" }, { headers });
      case "ban":
        await setUserStatus(id, "banned", action.reason);
        return NextResponse.json({ ok: true, message: "账号已停用" }, { headers });
      case "unban":
        await setUserStatus(id, "active", null);
        return NextResponse.json({ ok: true, message: "账号已恢复" }, { headers });
      case "membership":
        await setUserMembership(id, action.tier, action.days);
        return NextResponse.json({ ok: true, message: "会员信息已更新" }, { headers });
      case "credits": {
        const balance = await grantUserCredits(id, action.amount);
        return NextResponse.json(
          { ok: true, message: `已补充 ${action.amount} 次，当前余额 ${balance} 次`, balance },
          { headers },
        );
      }
      default:
        return NextResponse.json({ ok: false, error: "不支持的操作" }, { status: 400, headers });
    }
  } catch (err) {
    if (err instanceof AdminAccountError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 404, headers });
    }
    console.error("[admin/users/:id] action failed:", err);
    return NextResponse.json(
      { ok: false, error: "操作失败，请稍后重试" },
      { status: 503, headers },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (id === auth.userId) {
    return NextResponse.json(
      { ok: false, error: "不能删除自己的管理员账号" },
      { status: 400, headers },
    );
  }

  const overview = await getAdminUserOverview(id).catch(() => null);
  if (!overview) {
    return NextResponse.json({ ok: false, error: "账号不存在" }, { status: 404, headers });
  }
  if (isManagedAdminAccount({ id: overview.user.id, email: overview.user.email })) {
    return NextResponse.json(
      { ok: false, error: "系统管理员账号受环境变量管理，不可删除" },
      { status: 400, headers },
    );
  }

  try {
    await deleteAdminAccount(id);
    return NextResponse.json({ ok: true, message: "账号及其任务已删除" }, { headers });
  } catch (err) {
    if (err instanceof AdminAccountError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 404, headers });
    }
    console.error("[admin/users/:id] delete failed:", err);
    return NextResponse.json({ ok: false, error: "删除失败，请稍后重试" }, { status: 503, headers });
  }
}
