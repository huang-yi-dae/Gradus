"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { COMMERCE_PRODUCTS, DAILY_CREDITS, TRIAL_CREDITS } from "@/lib/commerce/catalog";
import { TIER_CONFIGS } from "@/lib/membership/tiers";
import { BLOOM_CHROMATIC } from "@/lib/design-tokens";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Heading } from "@/components/ui/heading";

import { Band, bandHeadingClass } from "./band";
import { BandWrap } from "./band-wrap";

const freeLimits = TIER_CONFIGS.free.limits;
const taskCapacity = {
  level: 5,
  label: "计划容量",
  value: `${freeLimits.maxTasks} 个学习计划`,
  note: `免费账号最多同时保留 ${freeLimits.maxTasks} 个计划。新建计划占用容量，并计入每日新建与删除合计 ${freeLimits.dailyTaskOpsLimit} 次的操作额度。生成前不会扣规划次数。`,
};

const sharedCredits = [
  { level: 1, label: "首次试用", value: `${TRIAL_CREDITS} 次完整规划`, note: "初次规划和按意见重排共用规划次数，每成功生成一份计划扣 1 次。" },
  { level: 3, label: "每日免费次数", value: `登录后每天可用 ${DAILY_CREDITS} 次`, note: "试用用完后，注册账号可使用当日免费次数，北京时间零点刷新，未用完的次数到期。" },
  taskCapacity,
];

const separateQuotas = [
  { level: 1, label: "初次规划", value: `注册账号每天 ${freeLimits.dailyAiGenerateLimit} 次`, note: "每次成功生成使用 1 次生成额度，访客每天可用 2 次。" },
  { level: 3, label: "按意见重排", value: `每天 ${freeLimits.dailyAiAdjustLimit} 次`, note: "每次成功重排单独计入调整额度，生成额度可继续用于初次规划。每日额度在北京时间零点刷新。" },
  taskCapacity,
];

const PAID_PACKS = [
  { level: 4, ...COMMERCE_PRODUCTS.pack10 },
  { level: 6, ...COMMERCE_PRODUCTS.pack30 },
];

export function LandingQuotaBand({ commerceEnabled }: { commerceEnabled: boolean }) {
  const zh = useChinese();
  const freeTiers = commerceEnabled ? sharedCredits : separateQuotas;
  return (
    <Band id="sec-quota" tone="light">
      <BandWrap>
        {!zh && <Eyebrow>Quota &amp; Pricing</Eyebrow>}
        <Heading level={2} spec="sec" className={bandHeadingClass}>
          先把额度说清楚，再让你开始
        </Heading>

        <div className="grid grid-cols-1 gap-5 min-[680px]:grid-cols-3">
          {freeTiers.map((tier) => (
            <div
              key={tier.label}
              className="relative overflow-hidden border border-bd-card bg-card p-6"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: BLOOM_CHROMATIC[tier.level] }}
                aria-hidden="true"
              />
              <Eyebrow kind="label" className="mb-2">
                {tier.label}
              </Eyebrow>
              <p className="font-chromatic text-display-sm leading-[1.15] font-bold text-ink">
                {tier.value}
              </p>
              <p className="mt-2 text-body-sm leading-[22px] text-text-2">{tier.note}</p>
            </div>
          ))}
        </div>

        {commerceEnabled && <div className="mt-5 grid grid-cols-1 gap-5 min-[680px]:grid-cols-2">
          {PAID_PACKS.map((pack) => (
            <div
              key={pack.sku}
              className="relative flex items-baseline justify-between gap-4 overflow-hidden border border-bd-card bg-card p-6"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: BLOOM_CHROMATIC[pack.level] }}
                aria-hidden="true"
              />
              <div>
                <p className="text-body font-bold text-ink">{zh ? `规划 ${pack.credits} 次包` : pack.name}</p>
                <p className="mt-1 text-body-sm leading-[22px] text-text-2">购买需登录，适用于首次规划和按意见重排</p>
              </div>
              <p className="font-chromatic text-title-lg leading-none font-bold text-error">
                ¥{(pack.amountCents / 100).toFixed(2)}
              </p>
            </div>
          ))}
        </div>}
      </BandWrap>
    </Band>
  );
}
