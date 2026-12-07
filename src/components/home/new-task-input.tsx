"use client";

/**
 * 新建学习目标对话框（⌘K / N / 顶栏按钮 / 空输入提交都汇聚到这里）。
 *
 * 走 <Modal layer="newTask"> 的弹层语言（§3：45% 墨色遮罩 + radius 20 白卡 +
 * 页头 / 滚动主体 / 底栏三段），因此不再需要 globals.css 的移动端 !important 补丁。
 * ESC 由 Modal 自身与 home-page 的关闭阶梯共同处理。
 *
 * 两种输入方式共用一个弹层：
 *   · goal：直接手写目标（原来的默认视图）
 *   · chat：不知道怎么写时，先和 AI 聊几句把目标问清楚，收敛结果回填成 goal
 */

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, MessageCircle, Sparkles, Tag as TagIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Chip, ChipRow } from "@/components/ui/chip";
import { ChromaticTrack } from "@/components/ui/chromatic-track";
import { Tag } from "@/components/ui/badge";
import { Mono } from "@/components/ui/eyebrow";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/utils/utils";
import { TagEditor } from "@/components/task/tag-badges";
import { NewTaskChat } from "./new-task-chat";
import { NewTaskQuotaHint } from "./new-task-quota-hint";
import { NewTaskUrlHint } from "./new-task-url-hint";
import { detectUrlHint, extractUrlClient, EXAMPLE_GOALS } from "./new-task-url";
import { useCreditBalance } from "./use-credit-balance";

interface Props {
  onClose: () => void;
  onSubmit: (goal: string, tags?: string[], demo?: boolean) => void;
  initialGoal?: string;
  demo?: boolean;
}

type View = "goal" | "chat";

export function NewTaskInput({ onClose, onSubmit, initialGoal = "", demo = false }: Props) {
  const { t } = useTranslation(undefined, { lng: "zh-CN" });
  const [view, setView] = useState<View>("goal");
  const [goal, setGoal] = useState(initialGoal);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTagEditor, setShowTagEditor] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  const detectedUrl = extractUrlClient(goal);
  const urlHint = detectedUrl ? detectUrlHint(detectedUrl) : null;
  const filled = !!goal.trim();
  // 额度已校验且为 0 时拦住提交：否则任务会建出来、分析却 403，留下一堆没有计划的僵尸任务
  const balance = useCreditBalance(!demo);
  const quotaExhausted = !demo && balance === 0;

  const handleSubmit = () => {
    if (!filled || quotaExhausted) return;
    if (demo) onSubmit(goal.trim(), selectedTags, true);
    else onSubmit(goal.trim(), selectedTags);
    onClose();
  };

  const handleExample = (text: string) => {
    setGoal(text);
    setTimeout(() => ref.current?.focus(), 0);
  };

  /** 对话收敛出目标：回填输入框并回到手写视图，由用户确认后自己按开始 */
  const handleUseGoal = (nextGoal: string) => {
    setGoal(nextGoal);
    setView("goal");
    setTimeout(() => ref.current?.focus(), 0);
  };

  const placeholder = detectedUrl ? t("newTask.placeholderUrl") : t("newTask.placeholderDefault");

  return (
    <Modal
      open
      onClose={onClose}
      layer="newTask"
      width={460}
      icon={
        <span className="inline-grid size-[22px] flex-none place-items-center rounded-tag bg-error-soft text-error">
          <Sparkles size={12} />
        </span>
      }
      title={view === "chat" ? t("newTask.chat.title") : t("newTask.title")}
      lang="zh-CN"
      bodyClassName="flex flex-col gap-2.5 px-4 py-3.5 sm:px-6 sm:py-4"
      footer={
        view === "chat" ? (
          <>
            <Mono className="hidden text-text-3 sm:block">{t("newTask.chat.footerHint")}</Mono>
            <div className="flex gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => setView("goal")}>
                {t("newTask.chat.back")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <Mono className="hidden text-text-3 sm:block">
              {demo ? "演示模式使用内置数据" : "按回车键开始分析 · 按住上档键再按回车键换行"}
            </Mono>
            <div className="flex gap-2.5">
              <Button variant="secondary" size="sm" onClick={onClose}>
                {t("newTask.cancel")}
              </Button>
              <Button
                size="sm"
                disabled={!filled || quotaExhausted}
                onClick={handleSubmit}
                title={quotaExhausted ? "规划次数已用完，可购买资源包或等待每日重置" : undefined}
              >
                <Sparkles size={13} />
                <span>
                  {demo
                    ? "开始演示"
                    : urlHint
                      ? t("newTask.submitWithUrl", {
                          label: t(`newTask.platforms.${urlHint.type}.label`),
                        })
                      : t("newTask.submit")}
                </span>
              </Button>
            </div>
          </>
        )
      }
    >
      {view === "chat" ? (
        <NewTaskChat onUseGoal={handleUseGoal} />
      ) : (
        <>
          <ChromaticTrack className="h-1 w-full rounded-full overflow-hidden" />
          {/* 示例快捷标签（输入为空时展示） */}
          {!filled && (
            <ChipRow className="gap-[5px]">
              {EXAMPLE_GOALS.map(({ key, Icon }) => (
                <Chip
                  key={key}
                  type="button"
                  className="gap-1 rounded-tag px-2 py-1 text-caption font-medium hover:border-error hover:bg-error-soft hover:text-error focus-visible:outline-error"
                  onClick={() => handleExample(t(`newTask.exampleValues.${key}`))}
                >
                  <Icon size={11} />
                  <span>{t(`newTask.examples.${key}`)}</span>
                </Chip>
              ))}
            </ChipRow>
          )}

          <Textarea
            ref={ref}
            value={goal}
            readOnly={demo}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={placeholder}
            rows={3}
            className={cn(
              "min-h-[72px] tracking-[-.01em] focus:border-error focus:shadow-none focus:ring-2 focus:ring-error/30",
              detectedUrl ? "border-error" : "border-bd-card"
            )}
          />

          {urlHint && <NewTaskUrlHint hint={urlHint} />}

          {/* 不知道怎么写时，先和 AI 聊清楚；演示模式不调用 AI，因此不出现 */}
          {!demo && (
            <button
              type="button"
              onClick={() => setView("chat")}
              className="flex w-fit cursor-pointer items-center gap-1 bg-transparent py-0.5 text-left text-caption font-semibold text-text-2 transition-colors hover:text-error"
            >
              <MessageCircle size={12} />
              {t("newTask.chat.entry")}
            </button>
          )}

          {/* 演示模式不请求额度接口，也不消耗规划次数 */}
          {demo ? (
            <p className="rounded-field bg-error-soft px-3 py-2 text-caption text-text-2">
              演示模式：使用内置计划数据，不调用 AI 或搜索，也不消耗规划次数。
            </p>
          ) : (
            <NewTaskQuotaHint balance={balance} />
          )}

          {/* 折叠式标签选择器：手机上默认紧凑，不占主输入视线 */}
          <div className="border-t border-bd-card pt-2">
            <button
              type="button"
              onClick={() => setShowTagEditor((v) => !v)}
              className="flex w-full cursor-pointer select-none items-center justify-between bg-transparent py-0.5 text-left"
            >
              <span className="flex items-center gap-[5px]">
                <TagIcon
                  size={11}
                  className={selectedTags.length > 0 ? "text-error" : "text-text-2"}
                />
                <span
                  className={cn(
                    "text-caption font-semibold",
                    selectedTags.length > 0 ? "text-ink" : "text-text-2"
                  )}
                >
                  标签 {selectedTags.length > 0 ? `(${selectedTags.length})` : "(可选)"}
                </span>
                {selectedTags.length > 0 && !showTagEditor && (
                  <span className="ml-1 flex gap-[3px]">
                    {selectedTags.slice(0, 2).map((tag) => (
                      <Tag key={tag} className="rounded-chip-sm px-1 py-0 text-2xs">
                        {tag}
                      </Tag>
                    ))}
                    {selectedTags.length > 2 && (
                      <span className="text-2xs text-text-2">
                        +{selectedTags.length - 2}
                      </span>
                    )}
                  </span>
                )}
              </span>
              <span className="flex items-center gap-0.5 text-caption text-text-2">
                <span className="text-micro">{showTagEditor ? "收起" : "展开"}</span>
                {showTagEditor ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </span>
            </button>

            {showTagEditor && (
              <div className="mt-1.5">
                <TagEditor tags={selectedTags} onChange={setSelectedTags} label="" />
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
