"use client";

import { Heading } from "@/components/ui/heading";

import { Band, bandHeadingClass } from "./band";
import { BandWrap } from "./band-wrap";
import { FeedItem } from "./feed-item";
import { GithubCard } from "./github-card";

const FEED = [
  {
    date: "2026.12.08",
    level: 6,
    title: "2.1.16：证书编号核验与六色收口",
    body: "结业证书与学习周报换成六色时间色谱，去掉深色风格切换。证书新增可核验编号，打开 /certificate/编号 就能查到持证人、对应任务和任务详情。会员中心改成先出骨架再填数据，付款到账后可用次数自动刷新；新建任务没建起来会明确提示，出错页的重试按钮改为真正重载。",
  },
  {
    date: "2026.12.08",
    level: 5,
    title: "2.1.15：中文官网、法务页与问题反馈",
    body: "官网只保留中文，首屏默认中文，社交分享卡也换成中文并改用当前配色；新增隐私政策与服务条款页面；许可改为可自托管、非商用免费；页脚新增问题反馈，扫码进飞书群，也可以直接发邮件。",
  },
  {
    date: "2026.12.02",
    level: 6,
    title: "2.1.14：博查检索与调用顺序",
    body: "新增博查检索。管理员可在个人中心调整检索来源与模型接口的调用顺序，为学习计划配置优先来源和备用模型。",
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
    body: "目标不明确时，模型会先询问再规划。新增月历和私人日历导出，修复购买回跳误判、切换账号后旧任务残留和分析失败后进度显示异常。",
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
    body: "链接可用性、域名权威分、新鲜度并行校验，模型不再凭空编造链接。",
  },
  {
    date: "2026.09.03",
    level: 4,
    title: "自动核查修订",
    body: "计划生成后执行一遍核查，认知层级跳跃或评分不足时自动重排。",
  },
] as const;

/**
 * 3 · What's New —— 《品牌与产品设计说明》§2.3
 * 左侧更新列表（版心 1fr 列，顶边一条细描边分隔行）+ 右侧 400px 深色开源卡。
 */
export function LandingWhatsNew() {
  return (
    <Band id="sec-whatsnew">
      <BandWrap layout="split">
        <div>
          <Heading level={2} spec="sec" className={bandHeadingClass}>
            最近更新了什么
          </Heading>
          <ul className="border-t border-bd-card">
            {FEED.map((item) => (
              <FeedItem key={item.title} {...item} />
            ))}
          </ul>
        </div>

        <GithubCard />
      </BandWrap>
    </Band>
  );
}
