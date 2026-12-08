"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { Diamond } from "lucide-react";

import { AiPill } from "@/components/ui/ai-pill";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { StartGateCta } from "@/components/auth/start-gate-cta";
import { TRIAL_CREDITS } from "@/lib/commerce/catalog";
import { PRODUCT_VERSION } from "@/lib/version";
import { cn } from "@/utils/utils";

import { wrapClass } from "./band-wrap";
import { HeroMock } from "./mock";

/**
 * 2 · Hero —— 《品牌与产品设计说明》§2.2
 * 左文（更新徽章 / 图标标语行 / 三行 64px 大标题 / 说明文 / 三按钮 / 脚注）
 * 右图为产品界面预览和规划进度。
 * 1180px 以下两列堆叠、视觉稿收成 560px 上限。
 */
export function LandingHero({ commerceEnabled = false }: { commerceEnabled?: boolean }) {
  const zh = useChinese();
  return (
    <section className={cn(wrapClass, "pt-[88px] pb-[108px]")}>
      <div className="grid grid-cols-1 items-center gap-14 min-[1180px]:grid-cols-[560px_1fr] min-[1180px]:gap-16">
        <div>
          <Badge
            state="plan"
            className="self-auto gap-[9px] border-bd-card bg-white pt-[7px] pr-[15px] pb-[7px] pl-3 text-caption font-normal tracking-[.04em]"
          >
            <span
              aria-hidden
              className="size-[7px] shrink-0 animate-pulse rounded-full bg-accent [animation-duration:1.8s]"
            />
            {zh ? "版本 " : "v"}{PRODUCT_VERSION} · 今日学习路线滚动与六色界面更新
          </Badge>

          {!zh && (<p className="mt-[26px] flex items-center gap-[9px] text-body tracking-[.02em] text-text-2">
            <Diamond size={14} aria-hidden className="shrink-0 text-error" />
            面向自主学习者的 AI 学习任务规划器
          </p>)}

          <Heading level={1} spec="hero" className="mt-3.5">
            从一个模糊的目标
            <br />
            到每天清楚要走
            <br />
            <span className="text-error">哪一级</span>
          </Heading>

          {!zh && (<p className="mt-[22px] max-w-[520px] font-chromatic text-[16px] leading-[27px] text-text-2">
            说出你想学什么。拾级把它拆成带排期、带真实资源、带认知层级递进的子任务，自动核查并修订计划，然后在你迈上每一级之后，把后面的日程悄悄接上。
          </p>)}

          <div className="mt-[34px] flex flex-wrap items-center gap-3.5">
            <StartGateCta className={buttonVariants({ variant: "default" })}>
              开始规划我的目标
            </StartGateCta>
            <a href="#sec-demo" className={buttonVariants({ variant: "outline" })}>
              看看它怎么工作
            </a>
            <a
              href="#sec-cap"
              className="group inline-flex items-center gap-[7px] px-1 py-2 text-body-lg font-bold text-ink"
            >
              {zh ? "了解认知层级设计" : "了解 Bloom 递进设计"}
              <span className="transition-transform duration-200 group-hover:translate-x-1">
                →
              </span>
            </a>
          </div>

          <p className="mt-[26px] font-mono text-caption tracking-[.03em] text-text-3">
            {commerceEnabled && `首次试用含 ${TRIAL_CREDITS} 次完整规划 · `}
            {zh ? "可自带模型密钥" : "BYOK 接入你自己的模型 · 数据留在你自己的库里"}
          </p>
        </div>

        <div className="relative pb-[26px] min-[1180px]:max-w-[560px]">
          <HeroMock />
          <AiPill
            tone="chromatic"
            label={zh ? "正在智能生成计划" : "AI 正在生成计划"}
            stage="阶段 2 / 4"
            className="absolute -bottom-4 left-0 min-[1180px]:-left-[34px]"
          />
        </div>
      </div>
    </section>
  );
}
