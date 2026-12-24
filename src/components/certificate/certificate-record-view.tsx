import Link from "next/link";
import { Check, SearchX, X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { GradusLogo } from "@/components/ui/gradus-logo";
import { Heading } from "@/components/ui/heading";
import { Mono } from "@/components/ui/eyebrow";
import { CertificateCardBody } from "@/components/share/certificate-card-body";
import { CARD_SURFACE_STYLE } from "@/components/share/share-card-palette";
import { BLOOM_CHROMATIC } from "@/lib/design-tokens";
import type { Subtask } from "@/lib/db/schema";
import type { CertificateRecord } from "@/lib/db/queries/certificates";

interface Props {
  code: string;
  year: string | null;
  record: CertificateRecord | null;
}

const formatDay = (value: Date | null) =>
  value ? value.toISOString().slice(0, 10).replace(/-/g, "/") : "未记录";

/**
 * 公开分享证书页：直接展示结业证书图片卡片与对应子阶段内容；
 * 点击右上角叉号或「进入工作区」即可关闭并直接以游客身份正常使用拾级。
 */
export function CertificateRecordView({ code, year, record }: Props) {
  const completed = record?.subtasks.filter((line) => line.completed).length ?? 0;
  const total = record?.subtasks.length ?? 0;
  const totalHours = record
    ? record.subtasks.reduce(
        (sum, line) => sum + (line.deepWorkHours ? line.deepWorkHours * Math.max(1, line.durationDays) : 0),
        0,
      )
    : 0;
  const totalDays = record
    ? record.totalDays > 0
      ? record.totalDays
      : record.subtasks.reduce((sum, line) => sum + Math.max(0, line.durationDays), 0)
    : 0;

  const cardSubtasks: Subtask[] = record
    ? record.subtasks.map((line, idx) => ({
        id: `${record.taskId}-${idx}`,
        taskId: record.taskId,
        title: line.title,
        description: line.description,
        durationDays: line.durationDays,
        startDay: idx,
        completed: line.completed,
        sortOrder: idx,
        resources: null,
        topic: null,
        urgency: null,
        importance: null,
        keywords: null,
        completedAt: null,
        timeFeedback: null,
        learningMethod: null,
        experience: null,
        bloomLevel: line.bloomLevel,
        deepWorkHours: line.deepWorkHours,
        createdAt: record.createdAt,
      }))
    : [];

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto bg-cream [scrollbar-width:thin]">
      <header className="sticky top-0 z-20 border-b border-bd-check bg-cream/95 backdrop-blur-xs">
        <div className="mx-auto flex w-[calc(100%_-_32px)] max-w-[1080px] items-center justify-between gap-4 py-3">
          <Link href="/app" className="inline-flex min-w-0 items-center gap-2">
            <GradusLogo size={24} />
            <b className="truncate font-chromatic text-title-sm font-extrabold tracking-[-.01em] text-ink">
              拾级 · 时间色谱
            </b>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className={buttonVariants({ variant: "app", size: "xs", className: "rounded-field px-3" })}
            >
              进入工作区
            </Link>
            <Link
              href="/app"
              aria-label="关闭分享页并进入拾级"
              title="关闭并返回工作区"
              className="grid size-8 place-items-center rounded-icon border border-bd-card bg-card text-text-2 transition-colors hover:border-ink hover:text-ink"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-[calc(100%_-_32px)] max-w-[1080px] pt-8 pb-20">
        {record ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[400px_minmax(0,1fr)]">
            {/* 左侧：结业证书图片卡片 */}
            <div className="flex justify-center lg:sticky lg:top-20">
              <div style={{ ...CARD_SURFACE_STYLE, width: "100%", maxWidth: 400, minHeight: "auto" }}>
                <CertificateCardBody
                  taskTitle={record.taskTitle}
                  code={code.toUpperCase()}
                  completedCount={completed}
                  totalSubtasks={total}
                  deepWorkHours={totalHours > 0 ? totalHours : undefined}
                  totalDays={totalDays}
                  subtasks={cardSubtasks}
                  todayStr={formatDay(record.startDate ?? record.createdAt)}
                />
              </div>
            </div>

            {/* 右侧：详细指标与全部子阶段内容 */}
            <div className="min-w-0">
              <Mono className="text-text-3">{`证书编号 ${code.toUpperCase()}`}</Mono>
              <Heading level={1} spec="page" className="mt-2 font-chromatic">
                {record.taskTitle}
              </Heading>
              <p className="mt-2 text-body text-text-2">
                持证人：{record.ownerName}
                {year ? ` · ${year} 年` : ""}
                {` · 起始于 ${formatDay(record.startDate ?? record.createdAt)}`}
              </p>

              <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-bd-card bg-bd-card">
                <div className="bg-card px-4 py-4">
                  <dt className="text-caption text-text-3">完成子阶段</dt>
                  <dd className="mt-1 font-chromatic text-title-lg font-extrabold text-ink">
                    {completed} / {total}
                  </dd>
                </div>
                <div className="bg-card px-4 py-4">
                  <dt className="text-caption text-text-3">深度专注</dt>
                  <dd className="mt-1 font-chromatic text-title-lg font-extrabold text-ink">
                    {totalHours > 0 ? `${totalHours.toFixed(1)} 小时` : "待记录"}
                  </dd>
                </div>
                <div className="bg-card px-4 py-4">
                  <dt className="text-caption text-text-3">花费天数</dt>
                  <dd className="mt-1 font-chromatic text-title-lg font-extrabold text-ink">
                    {totalDays > 0 ? `${totalDays} 天` : "待记录"}
                  </dd>
                </div>
              </dl>

              <h2 className="mt-8 font-chromatic text-title-sm font-bold text-ink">
                子阶段内容（共 {total} 个）
              </h2>
              <ol className="mt-3 flex flex-col gap-2.5">
                {record.subtasks.map((line, index) => (
                  <li
                    key={`${line.title}-${index}`}
                    className="flex items-start gap-3 rounded-field border border-bd-card bg-card px-4 py-3"
                  >
                    <span
                      className="mt-0.5 grid size-5 flex-none place-items-center rounded-full text-cream"
                      style={{
                        background: line.completed ? BLOOM_CHROMATIC[1] : "transparent",
                        border: line.completed ? "none" : "1px solid var(--bd-check)",
                      }}
                    >
                      {line.completed ? <Check size={12} strokeWidth={2} /> : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-body font-bold text-ink">{line.title}</div>
                      {line.description ? (
                        <p className="mt-1 text-body-sm leading-relaxed text-text-2">{line.description}</p>
                      ) : null}
                    </div>
                    <span className="shrink-0 font-mono text-caption text-text-3">{line.durationDays} 天</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-[640px] pt-8">
            <Mono className="text-text-3">{`证书编号 ${code.toUpperCase()}`}</Mono>
            <Heading level={1} spec="page" className="mt-3 font-chromatic">
              没有找到这个证书
            </Heading>
            <div className="mt-6 flex items-start gap-3 rounded-card border border-bd-card bg-card px-4 py-4">
              <SearchX size={18} strokeWidth={2} className="mt-0.5 flex-none text-text-3" aria-hidden="true" />
              <p className="text-body-sm leading-6 text-text-2">
                这个编号在系统里查不到对应记录。你可以点击右上角关闭按钮直接进入拾级体验。
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
