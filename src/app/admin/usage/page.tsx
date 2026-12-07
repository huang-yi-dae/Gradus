import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { UsageDashboard } from "@/components/admin/usage-dashboard";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminUsagePage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <AdminShell
      current="/admin/usage"
      title="调用用量"
      description="模型和检索的每一次调用都会落一条记录，可按时间、来源、模型和用户查看。"
    >
      <UsageDashboard />
    </AdminShell>
  );
}
