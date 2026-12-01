"use client";

import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ProductSku } from "@/lib/commerce/catalog";
import { useWatchaReturn } from "./use-watcha-return";

export function WatchaReturnPanel({ sku }: { sku: ProductSku }) {
  const { state, checking, timedOut, error, remaining, refresh } = useWatchaReturn(sku);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-16">
      <Card className="w-full text-center">
        {state === "available" ? (
          <>
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CheckCircle2 size={24} />
            </span>
            <h1 className="mt-4 text-title-lg font-bold text-ink">权益已可用</h1>
            <p className="mt-2 text-body text-text-2">当前可用 {remaining ?? 0} 次。</p>
          </>
        ) : state === "error" ? (
          <>
            <h1 className="text-title-lg font-bold text-ink">权益查询失败</h1>
            <p role="alert" className="mt-2 text-body text-error">{error}</p>
          </>
        ) : state === "unverified" ? (
          <>
            <h1 className="text-title-lg font-bold text-ink">
              {checking ? "正在查询权益" : "未找到本次购买记录"}
            </h1>
            <p className="mt-2 text-body text-text-2">可在会员中心查看当前可用次数。</p>
          </>
        ) : (
          <>
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-cream-light text-text-2">
              <Clock size={22} />
            </span>
            <h1 className="mt-4 text-title-lg font-bold text-ink">
              {timedOut ? "权益尚未确认" : "正在核对权益"}
            </h1>
            <p className="mt-2 text-body text-text-2">
              {timedOut
                ? "请稍后回到会员中心查看可用次数。若长时间未到账，请联系支持并提供支付宝交易号。"
                : "权益到账通常有几分钟延迟。页面会自动核对，也可稍后在会员中心查看。"}
            </p>
          </>
        )}
        <p className="mt-2 text-body-sm text-text-2">本次付款以支付宝账单与爱猹收商户后台为准。</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" size="sm" disabled={checking} onClick={refresh}>
            {checking ? "查询中…" : "刷新权益"}
          </Button>
          <Link href="/app" className={buttonVariants({ variant: "app", size: "sm" })}>
            返回拾级
          </Link>
        </div>
      </Card>
    </main>
  );
}
