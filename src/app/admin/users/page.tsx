import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { UserAdmin } from "@/components/admin/user-admin";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminUsersPage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <AdminShell
      current="/admin/users"
      title="账号管理"
      description="新建用于验收与演示的测试账号，并处理普通用户的登录、会员、额度与数据问题。所有操作都会让该账号的旧会话立即失效。"
    >
      <UserAdmin />
    </AdminShell>
  );
}
