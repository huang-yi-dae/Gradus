"use client";

import { useState } from "react";

import Image from "next/image";

import { Modal } from "@/components/ui/modal";
import { Mono } from "@/components/ui/eyebrow";
import { cn } from "@/utils/utils";

import { FOOT_LINK_CLASS } from "./foot-anchor";
import { CONTACT_EMAIL, FEISHU_ACCOUNT, FEISHU_GROUP_QR, GITHUB_PROFILE_URL } from "./links";

/** 联系渠道一行的排版：左边中文名，右边等宽值 */
const CHANNEL_CLASS = "flex flex-col gap-1 border-t border-bd-card py-3 first:border-t-0";

const VALUE_CLASS =
  "text-[14px] font-medium break-all text-ink underline decoration-bd-card underline-offset-4 transition-colors hover:decoration-ink";

/**
 * 页脚「问题反馈」入口 + 反馈弹层：
 * 飞书群二维码、飞书账号、GitHub 主页、邮箱四条渠道，和后端无关，纯静态展示。
 * 二维码与飞书账号通过 links.ts 的常量注入，素材没到位时对应区块不渲染，避免出现裂图。
 */
export function FeedbackEntry() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={FOOT_LINK_CLASS}>
        问题反馈
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Feedback"
        title="问题反馈"
        width={520}
      >
        <div className="flex flex-col">
          {FEISHU_GROUP_QR ? (
            <div className="flex flex-col items-center gap-2.5 border-b border-bd-card pb-5">
              <Image
                src={FEISHU_GROUP_QR}
                alt="飞书反馈群二维码"
                width={176}
                height={176}
                className="size-44 rounded-tile border border-bd-card bg-card object-contain p-2"
              />
              <Mono className="text-text-3">用飞书扫码进群</Mono>
              <p className="max-w-[36ch] text-center text-body-sm leading-[22px] text-text-2">
                二维码 7 天有效。过期或者扫不进群，直接发邮件给我们。
              </p>
            </div>
          ) : null}

          {FEISHU_ACCOUNT ? (
            <div className={CHANNEL_CLASS}>
              <Mono className="text-text-3">飞书账号</Mono>
              <span className={cn(VALUE_CLASS, "cursor-text")}>{FEISHU_ACCOUNT}</span>
            </div>
          ) : null}

          <div className={CHANNEL_CLASS}>
            <Mono className="text-text-3">GitHub</Mono>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={VALUE_CLASS}
            >
              {GITHUB_PROFILE_URL.replace("https://", "")}
            </a>
          </div>

          <div className={CHANNEL_CLASS}>
            <Mono className="text-text-3">邮箱</Mono>
            <a href={`mailto:${CONTACT_EMAIL}`} className={VALUE_CLASS}>
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}
