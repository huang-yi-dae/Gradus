import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProviderSettings } from "@/components/admin/provider-settings";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminProvidersPage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <AdminShell
      current="/admin/providers"
      title="服务调用顺序"
      description="决定 AI 生成与资源检索优先命中哪家服务商；停用后会自动落到下一位。"
    >
      <ProviderSettings />
    </AdminShell>
  );
}
