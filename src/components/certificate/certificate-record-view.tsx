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

/** 证书核验页：拿证书上的编号反查「谁、哪个任务、任务详情」。 */
export function CertificateRecordView({ code, year, record }: Props) {
  const completed = record?.subtasks.filter((line) => line.completed).length ?? 0;
  const total = record?.subtasks.length ?? 0;

  const rows = record
    ? [
        { label: "持证人", value: record.ownerName },
        { label: "任务", value: record.taskTitle },
        { label: "完成进度", value: `${completed} / ${total} 个子阶段` },
        { label: "开始日期", value: formatDay(record.startDate ?? record.createdAt) },
        { label: "任务编号", value: record.taskId },
        { label: "联系方式", value: record.ownerEmailMasked ?? "未公开" },
      ]
    : [];

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto bg-cream [scrollbar-width:thin]">
      <header className="border-b border-bd-card bg-card">
        <div className="mx-auto flex w-[calc(100%_-_44px)] items-center justify-between gap-4 py-3.5 min-[680px]:w-[min(880px,100%_-_80px)]">
          <Link href="/" className="inline-flex min-w-0 items-center gap-[9px]">
            <GradusLogo size={22} />
            <b className="truncate font-chromatic text-title-sm font-extrabold tracking-[-.01em] text-ink">拾级</b>
          </Link>
          <Link href="/" className="shrink-0 text-body-sm text-text-3 transition-colors duration-[.16s] hover:text-ink">
            返回首页
          </Link>
        </div>
      </header>

      <main className="mx-auto w-[calc(100%_-_44px)] max-w-[760px] pt-14 pb-24 min-[680px]:w-[min(760px,100%_-_80px)] min-[680px]:pt-20">
        <Mono className="text-text-3">{`证书编号 ${code.toUpperCase()}`}</Mono>
        <Heading level={1} spec="page" className="mt-3">
          {record ? "证书核验通过" : "没有找到这个证书"}
        </Heading>

        {record ? (
          <>
            <p className="mt-4 text-body-lg leading-[27px] text-text-2">
              {record.ownerName} 用「拾级」把「{record.taskTitle}」拆成 {total} 个认知台阶，已完成 {completed} 个。
              {year ? `证书签发于 ${year} 年。` : ""}
            </p>

            <dl className="mt-8 grid gap-px overflow-hidden rounded-card border border-bd-card bg-bd-card min-[680px]:grid-cols-2">
              {rows.map((row) => (
                <div key={row.label} className="bg-card px-4 py-3">
                  <dt className="text-2xs tracking-[.1em] text-text-3">{row.label}</dt>
                  <dd className="mt-1 text-body-sm font-medium break-words text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>

            <h2 className="mt-10 text-title-sm font-black text-ink">任务详情</h2>
            <ol className="mt-4 flex flex-col gap-2">
              {record.subtasks.map((line, index) => (
                <li key={`${line.title}-${index}`} className="flex items-center gap-3 rounded-tile border border-bd-card bg-card px-3.5 py-2.5">
                  <span
                    className="grid size-5 flex-none place-items-center rounded-full text-cream"
                    style={{ background: line.completed ? BLOOM_CHROMATIC[1] : "transparent", border: line.completed ? "none" : "1px solid var(--bd-check)" }}
                  >
                    {line.completed ? <Check size={11} strokeWidth={2} /> : null}
                  </span>
                  <span className="min-w-0 flex-1 text-body-sm text-ink">{line.title}</span>
                  {line.bloomLevel ? (
                    <span className="flex-none text-2xs text-text-3" style={{ color: BLOOM_CHROMATIC[line.bloomLevel as 1 | 2 | 3 | 4 | 5 | 6] }}>
                      第 {line.bloomLevel} 阶
                    </span>
                  ) : null}
                  <span className="w-12 flex-none text-right text-2xs text-text-3">{line.durationDays} 天</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <div className="mt-8 flex items-start gap-3 rounded-card border border-bd-card bg-card px-4 py-4">
            <SearchX size={18} className="mt-0.5 flex-none text-text-3" aria-hidden="true" />
            <p className="text-body-sm leading-6 text-text-2">
              这个编号在系统里查不到对应记录。请核对证书上的编号是否完整（形如 GRD-2026-XXXXXX-XXXX-XXXX），
              或把编号连同截图发到 2014596548@qq.com。
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
