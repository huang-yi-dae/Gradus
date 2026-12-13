import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/utils/utils";

/**
 * 管理后台统一外壳。
 *
 * 与工作区共用同一套主题 token（奶油底 / 墨色字 / 卡片描边），
 * 顶部统一展示管理后台入口、页标题和页签。
 */
const TABS = [
  { href: "/admin/usage", label: "调用用量" },
  { href: "/admin/users", label: "账号管理" },
  { href: "/admin/providers", label: "调用顺序" },
  { href: "/admin/courses", label: "课程审核" },
] as const;

export function AdminShell({
  current,
  title,
  description,
  children,
}: {
  current: (typeof TABS)[number]["href"];
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="h-full w-full overflow-y-auto bg-cream px-5 py-6 text-ink sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-card border border-bd-card bg-cream-light px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-micro tracking-[0.18em] text-text-3 uppercase">管理后台</p>
              <Heading level={1}>{title}</Heading>
              {description ? (
                <p className="max-w-2xl text-caption leading-relaxed text-text-2">{description}</p>
              ) : null}
            </div>
            <Link
              href="/app"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              返回工作区
            </Link>
          </div>

          <nav className="mt-4 flex flex-wrap gap-2 border-t border-bd-card pt-4">
            {TABS.map((tab) => {
              const active = tab.href === current;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-pill border px-4 py-1.5 text-caption transition-colors duration-150",
                    active
                      ? "border-ink bg-ink text-cream"
                      : "border-bd-card bg-card text-text-2 hover:border-ink hover:text-ink",
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </header>

        {children}
      </div>
    </main>
  );
}
