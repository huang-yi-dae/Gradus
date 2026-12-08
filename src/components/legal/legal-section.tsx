import { Mono } from "@/components/ui/eyebrow";

export interface LegalSectionProps {
  index: number;
  title: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
}

/**
 * 法务页条款块：等宽编号 + 衬线小标题 + 墨色正文。
 * 段落与条目二选一或并用，条目走圆点列表，与落地页版心同一套字号。
 */
export function LegalSection({ index, title, paragraphs, items }: LegalSectionProps) {
  return (
    <section className="border-t border-bd-card pt-7">
      <h2 className="flex items-baseline gap-3 font-chromatic text-title-sm font-bold text-ink">
        <Mono className="text-text-3">{String(index).padStart(2, "0")}</Mono>
        {title}
      </h2>
      {paragraphs?.map((paragraph) => (
        <p key={paragraph} className="mt-3 text-[15px] leading-[27px] text-text-2">
          {paragraph}
        </p>
      ))}
      {items ? (
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-[27px] text-text-2">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
