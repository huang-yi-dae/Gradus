import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

/** 管理后台入口：管理员落到账号管理，其他人回工作区。 */
export default async function AdminIndexPage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");
  redirect("/admin/users");
}