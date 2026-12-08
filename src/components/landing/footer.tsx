"use client";

import Link from "next/link";

import { GradusLogo } from "@/components/ui/gradus-logo";
import { Mono } from "@/components/ui/eyebrow";
import { PRODUCT_VERSION } from "@/lib/version";
import { cn } from "@/utils/utils";

import { BandWrap, wrapClass } from "./band-wrap";
import { FootCol } from "./foot-col";
import { FootSocial } from "./foot-social";
import type { FootLink } from "./foot-anchor";
import { appViewUrl, APP_URL, REPO_URL } from "./links";

const COLUMNS: { label: string; links: FootLink[] }[] = [
  {
    label: "产品",
    links: [
      { text: "今日面板", href: APP_URL },
      { text: "甘特视图", href: appViewUrl("timeline") },
      { text: "资源校验", href: "#sec-cap" },
    ],
  },
  {
    label: "资源",
    links: [
      { text: "项目说明", href: REPO_URL, external: true },
      {
        text: "开发者指南",
        href: `${REPO_URL}/blob/main/AGENTS.md`,
        external: true,
      },
      {
        text: "部署文档",
        href: `${REPO_URL}/blob/main/DEPLOY.md`,
        external: true,
      },
      { text: "更新日志", href: "#sec-whatsnew" },
    ],
  },
  {
    label: "关于",
    links: [
      { text: "品牌标识", href: `${REPO_URL}/tree/main/output`, external: true },
      { text: "设计说明", href: `${REPO_URL}/tree/main/output`, external: true },
      { text: "许可证（非商用）", href: `${REPO_URL}/blob/main/LICENSE`, external: true },
      { text: "联系方式", href: `${REPO_URL}/issues`, external: true },
    ],
  },
];

const LEGAL_LINK_CLASS =
  "text-body-sm text-text-3 transition-colors duration-[.16s] hover:text-ink";

/**
 * 8 · Footer —— 《品牌与产品设计说明》§2.8
 * 品牌 + 标语 / 三列链接两端分布 / 底栏版权、法条与社交图标。
 * 配色改为时间色谱：浅奶油底 + 墨字，顶部 2px 墨线收尾（与应用内接续排期色带同语言），
 * 不再是重构前的「深色带 + 黄字」。
 *
 * 隐私政策与服务条款是真实页面（/privacy、/terms），不再指向页内锚点或「筹备中」占位。
 */
export function LandingFooter() {
  return (
    <footer className="border-t-2 border-ink bg-cream-light pt-20 text-ink">
      <BandWrap layout="foot">
        <div>
          <GradusLogo size={22} showText />
        </div>

        <div className="grid grid-cols-3 gap-8 pt-1.5">
          {COLUMNS.map((column) => (
            <FootCol key={column.label} {...column} />
          ))}
        </div>
      </BandWrap>

      <div
        className={cn(
          wrapClass,
          "flex flex-col items-start gap-3.5 border-t border-bd-card pt-[22px] pb-[30px]",
          "min-[680px]:flex-row min-[680px]:items-center min-[680px]:justify-between min-[680px]:gap-6"
        )}
      >
        <Mono className="text-text-3">{`版权 © 2026 拾级 · 版本 ${PRODUCT_VERSION}`}</Mono>
        <nav className="flex gap-[22px]">
          <Link href="/privacy" className={LEGAL_LINK_CLASS}>
            隐私政策
          </Link>
          <Link href="/terms" className={LEGAL_LINK_CLASS}>
            服务条款
          </Link>
        </nav>
        <FootSocial />
      </div>
    </footer>
  );
}
