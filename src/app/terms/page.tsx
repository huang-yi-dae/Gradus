import type { Metadata } from "next";

import { LegalSection } from "@/components/legal/legal-section";
import { LegalShell } from "@/components/legal/legal-shell";
import { TERMS_SECTIONS } from "@/components/legal/terms-sections";

export const metadata: Metadata = {
  title: "用户协议",
  description: "拾级（Gradus）用户协议：账号与额度、会员与付费、AI 生成内容、证书核验与开源许可。",
};

/** 用户协议：条款正文见 src/components/legal/terms-sections.ts */
export default function TermsPage() {
  return (
    <LegalShell
      title="用户协议"
      updatedAt="2026 年 12 月 9 日"
      intro="这份协议约定你使用拾级（含官方演示站与自建实例）时的权利与边界：额度怎么算、会员与虚拟商品怎么退、生成内容能信到什么程度、证书会被谁看到、源码许可能做什么。"
    >
      {TERMS_SECTIONS.map((section, index) => (
        <LegalSection key={section.title} index={index + 1} {...section} />
      ))}
    </LegalShell>
  );
}
