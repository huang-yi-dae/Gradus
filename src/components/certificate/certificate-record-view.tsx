import Link from "next/link";
import { Check, SearchX } from "lucide-react";

import { GradusLogo } from "@/components/ui/gradus-logo";
import { Heading } from "@/components/ui/heading";
import { Mono } from "@/components/ui/eyebrow";
import { BLOOM_CHROMATIC } from "@/lib/design-tokens";
import type { CertificateRecord } from "@/lib/db/queries/certificates";

interface Props {
  code: string;
  year: string | null;
  record: CertificateRecord | null;
}

const formatDay = (value: Date | null) =>
  value ? value.toISOString().slice(0, 10).replace(/-/g, "/") : "未记录";

/** 公开结业证书详情页：展示完成的子阶段个数、深度专注时间、花费天数，以及各子阶段内容。 */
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

  const stats = record
    ? [
        { label: "完成子阶段", value: `${completed} / ${total}` },
        { label: "深度专注", value: totalHours > 0 ? `${totalHours.toFixed(1)} 小时` : "待记录" },
        { label: "花费天数", value: totalDays > 0 ? `${totalDays} 天` : "待记录" },
      ]
    : [];

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto bg-cream [scrollbar-width:thin]">
      <header className="border-b border-bd-check bg-cream">
        <div className="mx-auto flex w-[calc(100%_-_44px)] items-center justify-between gap-4 py-3 min-[680px]:w-[min(880px,100%_-_80px)]">
          <Link href="/" className="inline-flex min-w-0 items-center gap-2">
            <GradusLogo size={24} />
            <b className="truncate font-chromatic text-title-sm font-extrabold tracking-[-.01em] text-ink">拾级</b>
          </Link>
          <Link href="/" className="shrink-0 text-body-sm text-text-3 transition-colors duration-150 hover:text-ink">
            返回首页
          </Link>
        </div>
      </header>

      <main className="mx-auto w-[calc(100%_-_44px)] max-w-[760px] pt-12 pb-24 min-[680px]:w-[min(760px,100%_-_80px)] min-[680px]:pt-16">
        <Mono className="text-text-3">{`证书编号 ${code.toUpperCase()}`}</Mono>
        <Heading level={1} spec="page" className="mt-3 font-chromatic">
          {record ? record.taskTitle : "没有找到这个证书"}
        </Heading>

        {record ? (
          <>
            <p className="mt-3 text-body text-text-2">
              持证人：{record.ownerName}
              {year ? ` · ${year} 年` : ""}
              {` · 起始于 ${formatDay(record.startDate ?? record.createdAt)}`}
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-bd-card bg-bd-card">
              {stats.map((item) => (
                <div key={item.label} className="bg-card px-4 py-4">
                  <dt className="text-caption text-text-3">{item.label}</dt>
                  <dd className="mt-1 font-chromatic text-title-lg font-extrabold text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>

            <h2 className="mt-10 font-chromatic text-title-sm font-bold text-ink">
              子阶段内容（共 {total} 个）
            </h2>
            <ol className="mt-4 flex flex-col gap-2.5">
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
          </>
        ) : (
          <div className="mt-8 flex items-start gap-3 rounded-card border border-bd-card bg-card px-4 py-4">
            <SearchX size={18} strokeWidth={2} className="mt-0.5 flex-none text-text-3" aria-hidden="true" />
            <p className="text-body-sm leading-6 text-text-2">
              这个编号在系统里查不到对应记录。请核对证书上的编号是否完整（形如 GRD-2026-XXXXXX-XXXX-XXXX）。
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
