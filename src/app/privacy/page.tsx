import type { Metadata } from "next";

import { LegalSection } from "@/components/legal/legal-section";
import { LegalShell } from "@/components/legal/legal-shell";
import { PRIVACY_SECTIONS } from "@/components/legal/privacy-sections";

export const metadata: Metadata = {
  title: "隐私政策",
  description: "拾级（Gradus）隐私政策：收集哪些信息、数据存在哪里、如何导出与删除。",
};

/** 隐私政策：条款正文见 src/components/legal/privacy-sections.ts */
export default function PrivacyPage() {
  return (
    <LegalShell
      title="隐私政策"
      updatedAt="2026 年 12 月 13 日"
      intro="拾级把学习目标拆成可执行的子任务，也尽量少碰你的数据。这份政策说清楚：我们收集什么、放在哪里、你可以怎么拿走或删掉。"
    >
      {PRIVACY_SECTIONS.map((section, index) => (
        <LegalSection key={section.title} index={index + 1} {...section} />
      ))}
    </LegalShell>
  );
}
