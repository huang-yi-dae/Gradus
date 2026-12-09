"use client";

import Link from "next/link";

import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { ChromaticTrack } from "@/components/ui/chromatic-track";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/utils";

import { CopyCommandButton } from "./copy-command-button";
import { REPO_LABEL, REPO_URL } from "./links";

/**
 * What's New 右侧源码卡 —— 《品牌与产品设计说明》§2.3（原 `.gh-card`）：
 *
 * 这块原先是「深色底 + 黄色点缀」的旧品牌语言，与落地页其余部分
 * （暖纸底 + 朱红强调 + 时间色谱）割裂，看着像上个版本残留。
 * 现在改成暖纸白卡：顶部一条时间色谱六段色轨做身份锚点，正文墨色，
 * 唯一强调是句点的朱红，主按钮走应用内的墨色按钮。
 *
 * 许可口径：源码公开、可自托管，个人与非商业用途免费（PolyForm Noncommercial 1.0.0），
 * 商业使用需授权。相关条款见 /terms「开源许可与名称」一节。
 */
export function GithubCard({ className }: { className?: string }) {
  return (
    <Card
      tone="base"
      className={cn(
        "static top-auto gap-3 px-6 py-8",
        "min-[1180px]:sticky min-[1180px]:top-[100px]",
        className,
      )}
    >
      <ChromaticTrack />

      <Heading level={3} spec="sub" className="mt-0.5 text-[30px] leading-[40px] font-black">
        源码公开，
        <br />
        非商用免费<span className="text-error">。</span>
      </Heading>

      <p className="text-body-lg leading-[24px] text-text-2">
        一条命令部署到你自己的服务器上。个人学习与内部自用免费，对外商用需另行授权。
      </p>

      <code className="block break-all rounded-tile border border-bd-card bg-cream px-3 py-2.5 text-caption tracking-[.02em] text-ink">
        {REPO_LABEL}
      </code>

      <Link
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "app" }), "w-full")}
      >
        查看项目源代码
      </Link>
      <CopyCommandButton />
    </Card>
  );
}
