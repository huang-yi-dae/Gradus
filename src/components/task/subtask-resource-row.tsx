"use client";

import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";

import { ResourcePreviewPanel } from "@/components/home/resource-preview-panel";
import { openResource, type ResourceView } from "./subtask-resource-view";

interface SubtaskResourceRowProps {
  res: ResourceView;
}

export function SubtaskResourceRow({ res }: SubtaskResourceRowProps) {
  const showAlternative = !!res.url && !res.verified;
  return (
    <div className="mb-2 rounded-field border border-bd-card bg-cream-light px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-body leading-snug font-bold text-ink">{res.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-2 font-mono text-2xs font-medium tracking-[.05em] text-text-3">
            <span className={res.verified
              ? "rounded-chip-sm bg-accent-soft px-1.5 py-0.5 font-bold text-accent-ink"
              : "rounded-chip-sm border border-bd-field bg-cream px-1.5 py-0.5 font-bold text-text-2"}>
              {res.statusLabel}
            </span>
            {res.source}
            {res.authority !== null ? ` · 权威 ${(res.authority / 10).toFixed(1)}` : ""}
          </span>
          {(res.lastCheckedAt || res.statusEvidence || showAlternative) && (
            <div className="mt-1 space-y-1 text-body-sm text-text-2">
              {res.lastCheckedAt && <p>复检于 {new Date(res.lastCheckedAt).toLocaleString("zh-CN")}</p>}
              {res.statusEvidence && <p>{res.statusEvidence}</p>}
              {showAlternative && (
                <Button variant="link" size="xs" nativeButton={false} render={<a
                  href={`https://www.google.com/search?q=${encodeURIComponent(res.title)}`}
                  target="_blank" rel="noopener noreferrer" />}>查找替代资源</Button>
              )}
            </div>
          )}
        </div>
        {res.clickable && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => openResource(res)}
            title={res.url ? "在新标签页打开原链接" : "在新标签页搜索"}
            className="flex-none rounded-icon px-2 text-body-sm font-bold text-ink"
          >
            {res.url ? "打开" : "搜索"} <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
          </Button>
        )}
      </div>

      {res.url && res.verified && <ResourcePreviewPanel url={res.url} title={res.title} className="mt-2" />}
    </div>
  );
}
