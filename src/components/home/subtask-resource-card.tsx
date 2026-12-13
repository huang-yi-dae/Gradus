"use client";

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AUTHORITY_LABEL_CONFIG, FRESHNESS_CONFIG, URL_STATUS_CONFIG } from "@/lib/resource-display";
import { openExternalUrl } from "@/lib/safe-url";
import { resourceAvailability } from "@/lib/resources/resource-availability";
import type { TrustableResource } from "@/lib/tavily";
import { cn } from "@/utils/utils";
import { ResourceIcon } from "./resource-icon";
import { ResourcePreviewPanel } from "./resource-preview-panel";

export type ModalResource = Omit<TrustableResource, "type" | "trust_level"> & {
  type: string;
  trust_level?: TrustableResource["trust_level"];
};

interface Props {
  resource: ModalResource;
  accent?: string;
  tint?: string;
}

const TYPE_MARKS = new Map([["course", "课"], ["search", "搜"], ["person", "人"]]);

export function SubtaskResourceCard({ resource, accent, tint }: Props) {
  const { t } = useTranslation();
  const availability = resourceAvailability(resource);
  const url = availability.url;
  const searchQuery = resource.searchQuery;
  const verified = availability.usable;
  const urlStatus = URL_STATUS_CONFIG[resource.url_status ?? "unchecked"] ?? URL_STATUS_CONFIG.unchecked;
  const freshness = FRESHNESS_CONFIG[resource.freshness ?? "unknown"] ?? FRESHNESS_CONFIG.unknown;
  const authority = AUTHORITY_LABEL_CONFIG[resource.authority_label ?? "unknown"] ?? AUTHORITY_LABEL_CONFIG.unknown;
  const dead = urlStatus.warn;
  const ended = availability.ended;
  const openable = verified || availability.searchOnly;

  return (
    <article className="min-w-0 rounded-field border border-l-4 border-bd-card bg-cream-light p-3" style={{ borderInlineStartColor: accent }}>
      <div className="flex items-start gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-tag bg-card font-mono text-caption font-bold text-ink" style={{ backgroundColor: tint }} aria-hidden="true">
          {TYPE_MARKS.get(resource.type) ?? "链"}
        </span>
        <div className="min-w-0 flex-1">
          {openable ? (
            <Button
              variant="link"
              size="xs"
              className="h-auto w-full justify-between gap-2 whitespace-normal p-0 text-left font-bold text-ink hover:text-error"
              onClick={() => {
                if (url) openExternalUrl(url);
                else if (searchQuery) window.open(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`, "_blank", "noopener,noreferrer");
              }}
            >
              <span className="min-w-0 break-words">{resource.title}</span>
              <ExternalLink aria-hidden="true" size={12} className="shrink-0" />
            </Button>
          ) : (
            <p className="break-words text-body-sm font-bold text-text-2">{resource.title}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {!dead && !ended && (
              <Tag className={cn("rounded-chip-sm px-1.5 py-0.5", verified && "border-success-soft bg-success-soft text-success")}>
                {availability.label}
              </Tag>
            )}
            {resource.url_status !== undefined && !ended && !availability.course && (
              <Tag className="rounded-chip-sm px-1.5 py-0.5" style={{ color: urlStatus.color, background: urlStatus.bg, borderColor: urlStatus.border }}>
                <ResourceIcon name={urlStatus.icon} /> {urlStatus.label}
              </Tag>
            )}
            {resource.url_status !== undefined && resource.authority_score !== undefined && (
              <Tag className="rounded-chip-sm px-1.5 py-0.5"><ResourceIcon name={authority.icon} /> {authority.label} {resource.authority_score}/10</Tag>
            )}
            {ended && <Tag className="rounded-chip-sm border-error-soft bg-error-soft px-1.5 py-0.5 text-error">已结束 · 不可学</Tag>}
            {resource.url_status !== undefined && resource.freshness && resource.freshness !== "unknown" && (
              <Tag className="rounded-chip-sm px-1.5 py-0.5" style={{ color: freshness.color }}><ResourceIcon name={freshness.icon} /> {freshness.label}</Tag>
            )}
          </div>
          {(resource.platform || resource.author) && (
            <p className="mt-1 text-micro text-text-2">
              {[resource.platform, resource.author && `作者 ${resource.author}`].filter(Boolean).join(" · ")}
            </p>
          )}
          {resource.snippet && <p className="mt-1 line-clamp-2 text-body-sm text-text-2">{resource.snippet}</p>}
          {!dead && url && <p className="mt-1 truncate font-mono text-micro text-text-2" title={url}>{url}</p>}
          {dead && <p className="mt-1 text-body-sm text-error">{t("subtaskDetail.deadLink")}</p>}
          {ended && <p className="mt-1 text-body-sm text-error">链接能打开，但课程已结课或内容已下架，建议换一个资源。</p>}
          {!resource.url && searchQuery && (
            <p className="mt-1 break-words font-mono text-micro text-text-2">{t("subtaskDetail.search", { query: searchQuery })}</p>
          )}
        </div>
      </div>
      {resource.url && url && verified && <ResourcePreviewPanel url={url} title={resource.title} className="mt-2" />}
      {resource.url && !verified && <Button variant="link" size="xs" render={<a
        href={`https://www.google.com/search?q=${encodeURIComponent(resource.title)}`}
        target="_blank" rel="noopener noreferrer" />}>查找替代资源</Button>}
    </article>
  );
}
