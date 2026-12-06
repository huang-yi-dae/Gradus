"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import type { ReactNode } from "react";

import { Eyebrow } from "@/components/ui/eyebrow";
import { Heading } from "@/components/ui/heading";

import { Band, bandHeadingClass } from "./band";
import { BandWrap } from "./band-wrap";
import { PrivacyCard } from "./privacy-card";

type PrivacyEntry = {
  key: string;
  title: string;
  titleZh?: string;
  body: ReactNode;
  bodyZh?: ReactNode;
};

const CARDS: readonly PrivacyEntry[] = [
  {
    key: "byok",
    title: "BYOK",
    titleZh: "自带模型密钥",
    bodyZh: "将模型接口密钥填入自己的环境变量。",
    body: (
      <>
        自带模型密钥。<code>AI_PROVIDER_API_KEY</code>{" "}
        在你自己的环境变量里，我们不代持、不经转售。
      </>
    ),
  },
  {
    key: "self-host",
    title: "自托管",
    bodyZh: "可在自己的服务器上容器化部署，也可选择托管部署。",
    body: (
      <>
        已从平台解耦，<code>package.json</code>{" "}
        里没有任何厂商 SDK。Docker 或 Vercel 一键起。
      </>
    ),
  },
  {
    key: "export",
    title: "数据可导出",
    bodyZh: "可以从自己的数据库导出任务、子任务和排期。",
    body: <>任务、子任务、排期都是你自己库里的表结构，Drizzle schema 就是契约。</>,
  },
  {
    key: "no-tracking",
    title: "无行为追踪",
    bodyZh: "仅统计页面访问量，可关闭统计。",
    body: (
      <>
        不做学习行为画像，不埋营销事件。Analytics 只有一个页面计数，可关。
      </>
    ),
  },
];

/**
 * 6 · 隐私 —— 《品牌与产品设计说明》§2.6
 * 暖纸底 + 墨字 + 四张白卡（时间色谱：深色带语言已随重构退场，
 * 强调色交给朱红，点缀黄只留给「此刻」）。
 * 1180px 以下两列、680px 以下单列。
 */
export function LandingPrivacyBand() {
  const zh = useChinese();
  return (
    <Band id="sec-privacy" tone="base">
      <BandWrap>
        {!zh && <Eyebrow>Privacy &amp; Ownership</Eyebrow>}
        <Heading
          level={2}
          spec="sec"
          className={`${bandHeadingClass} max-w-[620px]`}
        >
          你的学习数据，
          <br />
          <span className="text-error">只属于你和你的服务器</span>
        </Heading>
        <div className="grid grid-cols-1 gap-[18px] min-[680px]:grid-cols-2 min-[1180px]:grid-cols-[repeat(4,minmax(0,1fr))]">
          {CARDS.map((card) => (
            <PrivacyCard key={card.key} title={zh ? card.titleZh ?? card.title : card.title} body={zh ? card.bodyZh ?? card.body : card.body} />
          ))}
        </div>
      </BandWrap>
    </Band>
  );
}
