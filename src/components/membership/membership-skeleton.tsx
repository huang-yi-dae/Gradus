"use client";

/**
 * 会员中心首屏骨架：接口还没回来时先占住版式，避免整块空白等加载。
 */

export function MembershipSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="正在加载会员权益">
      <div className="h-16 rounded-xl border border-border bg-muted/30" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-2.5 rounded-xl border border-border bg-card p-3.5">
            <div className="h-3 w-28 rounded-full bg-muted" />
            <div className="h-1.5 w-full rounded-full bg-muted/70" />
            <div className="h-2.5 w-36 rounded-full bg-muted/60" />
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">正在同步你的权益与规划次数…</p>
    </div>
  );
}
