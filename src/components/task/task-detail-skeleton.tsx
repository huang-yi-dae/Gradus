"use client";

import { Card } from "@/components/ui/card";

/**
 * 任务详情页骨架屏：与双栏版面（主列页头/进度/甘特/清单 + 右侧 380px 详情面板）一致，
 * 使用暖纸中性色块避免加载时的白屏跳动。
 */
export function TaskDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="正在加载任务详情" className="animate-pulse">
      <div className="mb-4 h-4 w-28 rounded-chip-sm bg-bd-card/70" />

      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 max-lg:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="border-b-2 border-bd-card pb-5">
            <div className="flex items-center gap-3">
              <div className="h-5 w-16 rounded-pill bg-bd-card/70" />
              <div className="h-2 w-24 rounded-chip-sm bg-bd-card/70" />
            </div>
            <div className="mt-3 h-8 w-2/3 rounded-tag bg-bd-card/80" />
            <div className="mt-2.5 h-4 w-1/2 rounded-chip-sm bg-bd-card/60" />
          </div>

          <Card size="sm" className="gap-4 p-5">
            <div className="grid grid-cols-2 gap-4 border-b border-bd-card pb-4 sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-12 rounded-chip-sm bg-bd-card/60" />
                  <div className="h-6 w-16 rounded-tag bg-bd-card/80" />
                </div>
              ))}
            </div>
            <div className="h-2 w-full rounded-chip-sm bg-bd-card/70" />
          </Card>

          <Card size="sm" className="gap-3 p-5">
            <div className="h-5 w-28 rounded-tag bg-bd-card/80" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-8 w-full rounded-tag bg-bd-card/50" />
            ))}
          </Card>
        </div>

        <Card size="sm" className="gap-4 p-5">
          <div className="flex items-center gap-2">
            <div className="h-5 w-14 rounded-pill bg-bd-card/70" />
            <div className="h-4 w-20 rounded-chip-sm bg-bd-card/60" />
          </div>
          <div className="h-6 w-3/4 rounded-tag bg-bd-card/80" />
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-field bg-bd-card/50" />
            ))}
          </div>
          <div className="h-20 rounded-field bg-bd-card/50" />
        </Card>
      </div>
    </div>
  );
}
