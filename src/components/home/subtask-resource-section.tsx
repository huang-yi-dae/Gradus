"use client";

import { BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Tag } from "@/components/ui/badge";
import { BLOOM_CHROMATIC_TINT, bloomChromatic } from "@/lib/design-tokens";
import { SubtaskResourceCard, type ModalResource } from "./subtask-resource-card";

interface Props {
  resources: ModalResource[];
  verifiedCount: number;
  level?: number;
}

export function SubtaskResourceSection({ resources, verifiedCount, level }: Props) {
  const { t } = useTranslation();
  if (!resources.length) return null;

  const accent = level === undefined ? undefined : bloomChromatic(level);
  const tint = level === undefined ? undefined : BLOOM_CHROMATIC_TINT[level];

  return (
    <section className="flex flex-col gap-2" aria-label={t("subtaskDetail.recommendedRes")}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex items-center gap-2 text-body-sm font-bold text-ink">
          <span className="grid size-6 place-items-center rounded-tag bg-cream-light" style={{ backgroundColor: tint }}>
            <BookOpen size={13} aria-hidden="true" />
          </span>
          {t("subtaskDetail.recommendedRes")}
        </h3>
        <Tag className="px-1.5 py-0.5">
          {verifiedCount > 0
            ? t("subtaskDetail.verifiedCount", { count: verifiedCount })
            : t("subtaskDetail.clickToSearch")}
        </Tag>
      </div>
      {resources.map((resource, index) => (
        <SubtaskResourceCard key={index} resource={resource} accent={accent} tint={tint} />
      ))}
      <p className="border-t border-bd-card pt-2 text-micro leading-relaxed text-text-2">
        {t("subtaskDetail.legendAccessible")} · {t("subtaskDetail.legendSearch")} ·{" "}
        {t("subtaskDetail.legendAuthority")} · {t("subtaskDetail.legendFreshness")}
      </p>
    </section>
  );
}
