"use client";

import { useChinese } from "@/components/i18n/use-chinese";

import { Eyebrow } from "@/components/ui/eyebrow";
import { Heading } from "@/components/ui/heading";

import { Band, bandHeadingClass } from "./band";
import { BandWrap } from "./band-wrap";
import { FeedItem } from "./feed-item";
import { GithubCard } from "./github-card";

const FEED = [
  {
    date: "2026.12.02",
    level: 6,
    title: "2.1.14：博查检索与调用顺序",
    body: "新增博查检索。管理员可在个人中心调整检索来源和模型 API 的调用顺序，为学习计划配置优先来源和备用模型。",
  },
  {
    date: "2026.12.02",
    level: 3,
    title: "2.1.13：固定今日路线与统一配色",
    body: "今日学习路线固定标题和筛选，任务在列表内滚动。AI 浮标、等级徽标和推荐资源卡统一到时间色谱，站内预览可在弹窗内打开。",
  },
  {
    date: "2026.12.02",
    level: 4,
    title: "2.1.12：历史任务滚动与界面优化",
    body: "任务色谱里的历史任务改为在列表内滚动，任务再多也不会拉长页面。新建学习任务弹窗采用六色版配色。",
  },
  {
    date: "2026.12.02",
    level: 6,
    title: "2.1.1–2.1.11：规划、日历与问题修复",
    body: "目标不明确时，AI 会先询问再规划。新增月历和私人日历导出，修复购买回跳误判、切换账号后旧任务残留和分析失败后进度显示异常。",
  },
  {
    date: "2026.11.27",
    level: 5,
    title: "2.1.0：六色时间色谱与购买入口",
    body: "四个学习视图与任务详情统一使用认知层级色谱，完善新手引导、桌面扫码和移动端购买入口。",
  },
  {
    date: "2026.11.24",
    level: 1,
    title: "0.2.0：口径对齐与配额透明",
    body: "今日面板 / 天梯 / 详情的认知层级与工时口径统一；资源校验到「课是否还开着」；免费额度改为试用 3 次 + 每天 1 次并写进落地页；桌面端购买改为扫码。",
  },
  {
    date: "2026.09.18",
    level: 2,
    title: "全局接续排期",
    body: "新目标不再挤压旧计划，自动从最末结束日 + 1 接续，超过 7 天空档则回退到今天。",
  },
  {
    date: "2026.09.11",
    level: 3,
    title: "资源三维可信度校验",
    body: "URL 存活、域名权威分、新鲜度并行校验，AI 不再凭空编造链接。",
  },
  {
    date: "2026.09.03",
    level: 4,
    title: "自动核查修订",
    body: "计划生成后跑一遍 VALIDATE，Bloom 层级跳跃或评分不足时自动重排。",
  },
] as const;

/**
 * 3 · What's New —— 《品牌与产品设计说明》§2.3
 * 左侧更新列表（版心 1fr 列，顶边一条细描边分隔行）+ 右侧 400px 深色开源卡。
 */
export function LandingWhatsNew() {
  const zh = useChinese();
  return (
    <Band id="sec-whatsnew">
      <BandWrap layout="split">
        <div>
          {!zh && <Eyebrow>What&apos;s New</Eyebrow>}
          <Heading level={2} spec="sec" className={bandHeadingClass}>
            最近更新了什么
          </Heading>
          <ul className="border-t border-bd-card">
            {FEED.map((item) => (
              <FeedItem key={item.title} {...item}
                body={zh ? item.body.replace("API", "接口").replace("AI", "智能助手").replace("URL 存活", "链接可用性").replace("跑一遍 VALIDATE", "执行核查").replace("Bloom ", "布鲁姆") : item.body}
              />
            ))}
          </ul>
        </div>

        <GithubCard />
      </BandWrap>
    </Band>
  );
}
