import Link from "next/link";
import { redirect } from "next/navigation";
import { UsageDashboard } from "@/components/admin/usage-dashboard";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminUsagePage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <main className="h-full w-full overflow-y-auto bg-cream px-5 py-6 text-ink sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bd-card pb-4">
          <div className="space-y-1">
            <Heading level={1}>调用用量</Heading>
            <p className="text-caption text-text-2">
              模型和检索的每一次调用都会落一条记录，可按时间、来源、模型和用户查看。
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/providers" className={buttonVariants({ variant: "outline", size: "sm" })}>
              调用顺序
            </Link>
            <Link href="/app" className={buttonVariants({ variant: "outline", size: "sm" })}>
              返回工作区
            </Link>
          </div>
        </div>
        <UsageDashboard />
      </div>
    </main>
  );
}
