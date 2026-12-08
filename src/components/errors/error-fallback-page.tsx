"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, Home, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button, buttonVariants } from "@/components/ui/button";
import { ErrorPageShell } from "@/components/errors/error-page-shell";
import { cn } from "@/utils/utils";

type ErrorFallbackPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * reset() 有时退不出错误边界：错误来自客户端状态更新、或 RSC 载荷本身有问题时，
 * 重新渲染会立刻再抛一次，用户看到的就是「点了重试没反应」。
 * 因此重试除了 reset 之外还补一手：组件若在 900ms 后仍挂载着（说明边界没退出），
 * 就整页重载一次。reset 成功时本组件会被卸载，定时器在清理阶段被取消，不会误重载。
 */
const RELOAD_FALLBACK_MS = 900;

export function ErrorFallbackPage({ error, reset }: ErrorFallbackPageProps) {
  const zh = useChinese();
  const { t } = useTranslation();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const alive = useRef(true);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
    };
  }, []);

  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  const handleRetry = () => {
    if (retrying) return;
    setRetrying(true);
    try {
      // 先让边界重新渲染子树，再顺手刷新一遍服务端数据，避免用同一份坏载荷重放
      reset();
      router.refresh();
    } catch {
      // reset 本身抛错就直接靠下面的兜底重载
    }
    reloadTimer.current = setTimeout(() => {
      if (alive.current) window.location.reload();
    }, RELOAD_FALLBACK_MS);
  };

  const showDetails =
    !zh && process.env.NODE_ENV === "development" && Boolean(error.message);

  return (
    <ErrorPageShell>
      <div className="flex flex-col items-center text-center">
        <div className="mb-6 flex size-16 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/5 shadow-sm">
          <AlertCircle
            className="size-8 text-destructive"
            strokeWidth={2}
          />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("errors.generic.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {t("errors.generic.description")}
        </p>

        {showDetails ? (
          <p className="mt-4 max-w-full rounded-lg border border-border/80 bg-muted/50 px-3 py-2 text-left font-mono text-xs text-muted-foreground break-all">
            {error.message}
            {error.digest ? (
              <span className="mt-1 block text-[0.65rem] opacity-70">
                digest: {error.digest}
              </span>
            ) : null}
          </p>
        ) : null}

        <div className="mt-8 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Button size="lg" className="gap-2" onClick={handleRetry} disabled={retrying}>
            <RotateCcw className="size-4" strokeWidth={2} />
            {t("errors.generic.tryAgain")}
          </Button>
          <Link
            href="/app"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2")}
            onClick={(event) => {
              // 已经在 /app 时点它，客户端导航到同一路由可能是空转，这里整页重载一次
              if (window.location.pathname === "/app") {
                event.preventDefault();
                window.location.reload();
              }
            }}
          >
            <Home className="size-4" strokeWidth={2} />
            {t("errors.generic.backHome")}
          </Link>
        </div>
      </div>
    </ErrorPageShell>
  );
}
