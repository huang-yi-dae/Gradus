import { Card } from "@/components/ui/card";

export default function AppLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="正在加载工作区"
      className="flex h-full flex-col overflow-hidden bg-cream"
    >
      <div className="flex h-[60px] flex-none items-center justify-between border-b border-bd-check px-4 md:h-[76px] md:px-6 lg:px-10">
        <div className="h-6 w-36 animate-pulse rounded-tag bg-bd-card/70" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 animate-pulse rounded-icon bg-bd-card/60" />
          <div className="size-8 animate-pulse rounded-icon bg-bd-card/60" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 animate-pulse grid-cols-1 gap-6 p-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-7 w-40 rounded-tag bg-bd-card/80" />
          <Card size="sm" className="gap-3 p-4">
            <div className="h-4 w-24 rounded-chip-sm bg-bd-card/60" />
            <div className="h-8 w-20 rounded-tag bg-bd-card/80" />
          </Card>
          <Card size="sm" className="gap-2 p-4">
            <div className="h-4 w-28 rounded-chip-sm bg-bd-card/60" />
            <div className="h-3 w-full rounded-chip-sm bg-bd-card/50" />
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <div className="border-b-2 border-bd-card pb-3">
            <div className="h-7 w-44 rounded-tag bg-bd-card/80" />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 w-full rounded-card border border-bd-card bg-card/60" />
          ))}
        </div>
      </div>
    </div>
  );
}
