import Link from "next/link";
import { redirect } from "next/navigation";
import { ProviderSettings } from "@/components/admin/provider-settings";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AdminProvidersPage() {
  if (!isAdminUser(await getCurrentUser())) redirect("/app");

  return (
    <main className="h-full w-full overflow-y-auto bg-cream px-5 py-6 text-ink sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bd-card pb-4">
          <Heading level={1}>服务调用顺序</Heading>
          <Link href="/app" className={buttonVariants({ variant: "outline", size: "sm" })}>返回工作区</Link>
        </div>
        <ProviderSettings />
      </div>
    </main>
  );
}
