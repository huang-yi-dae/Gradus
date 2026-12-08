import type { Metadata } from "next";

import { LegalSection } from "@/components/legal/legal-section";
import { LegalShell } from "@/components/legal/legal-shell";
import { TERMS_SECTIONS } from "@/components/legal/terms-sections";

export const metadata: Metadata = {
  title: "服务条款",
  description: "拾级（Gradus）服务条款：额度与付费、AI 生成内容、使用规范与许可口径。",
};

/** 服务条款：条款正文见 src/components/legal/terms-sections.ts */
export default function TermsPage() {
  return (
    <LegalShell
      title="服务条款"
      updatedAt="2026 年 12 月 8 日"
      intro="这份条款约定你使用拾级（含官方演示站与自建实例）时的权利与边界：额度怎么算、生成内容能信到什么程度、源码许可允许什么。"
    >
      {TERMS_SECTIONS.map((section, index) => (
        <LegalSection key={section.title} index={index + 1} {...section} />
      ))}
    </LegalShell>
  );
}
