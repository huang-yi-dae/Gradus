"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DEMO_TOUR_STEPS } from "./demo-tour-steps";
import { getTourCardRect, getTourMaskRects, getTourSpotlightRect } from "./tour-position";
import { TourSpotlight } from "./tour-spotlight";
import { TourCard } from "./tour-card";
import type { Phase } from "./analysis-types";

interface DemoTourProps {
  /** 演示会话是否存活（示例计划还在客户端 store 里） */
  active: boolean;
  /** 演示条目当前阶段：重排动画开始时引导自动让位，结束后接着下一步 */
  phase?: Phase;
  /** 任务详情等更高层级弹层打开时引导让位，关掉后回到当前步 */
  detailOpen?: boolean;
  /** 末步动作：结束演示并清除示例数据 */
  onFinish: () => void;
}

function isRunning(phase?: Phase): boolean {
  return phase !== undefined && phase !== "done" && phase !== "idle" && phase !== "error";
}

/**
 * 演示收尾引导（聚光灯 + 气泡卡片，复用新手引导的同一套视觉与定位算法）。
 * 四步：采纳修订建议 → 按意见重排 → 看子任务详情 → 结束演示并清除示例数据。
 */
export function DemoTour({ active, phase, detailOpen = false, onFinish }: DemoTourProps) {
  const [open, setOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const started = useRef(false);
  const suspended = useRef<number | null>(null);
  const hiddenByDetail = useRef(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const step = DEMO_TOUR_STEPS[currentStepIndex];

  // 演示计划就绪后自动接手；演示结束（会话失效）后复位，方便再次演示
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!active) {
      started.current = false;
      suspended.current = null;
      if (open) setOpen(false);
      return;
    }
    if (started.current) return;
    if (phase === "done") {
      started.current = true;
      setCurrentStepIndex(suspended.current ?? 0);
      suspended.current = null;
      setOpen(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [active, open, phase]);

  // 重排会重播规划动画（更高层级的弹层），引导先让位，动画结束后接着下一步
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isRunning(phase)) {
      if (open) {
        suspended.current = Math.min(currentStepIndex + 1, DEMO_TOUR_STEPS.length - 1);
        setOpen(false);
      }
      return;
    }
    if (phase === "done" && !open && suspended.current !== null) {
      setCurrentStepIndex(suspended.current);
      suspended.current = null;
      setOpen(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [currentStepIndex, open, phase]);

  // 任务详情弹层比引导层级更高：弹层打开时引导整体让位，关掉后回到当前步
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (detailOpen) {
      if (open) {
        hiddenByDetail.current = true;
        setOpen(false);
      }
      return;
    }
    if (!open && hiddenByDetail.current) {
      hiddenByDetail.current = false;
      setOpen(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [detailOpen, open]);

  const handleClose = useCallback(() => {
    setCurrentStepIndex(0);
    setOpen(false);
  }, []);

  const handleNext = useCallback(() => {
    if (currentStepIndex < DEMO_TOUR_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
      return;
    }
    setOpen(false);
    onFinish();
  }, [currentStepIndex, onFinish]);

  const handlePrev = useCallback(() => {
    if (currentStepIndex > 0) setCurrentStepIndex((prev) => prev - 1);
  }, [currentStepIndex]);

  const updateTargetRect = useCallback(() => {
    if (!open || !step) return;
    let el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el && step.fallbackSelector) {
      el = document.querySelector(step.fallbackSelector) as HTMLElement | null;
    }
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect(rect);
        return;
      }
    }
    setTargetRect(null);
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const rafId = requestAnimationFrame(() => { updateTargetRect(); });
    const handleResize = () => updateTargetRect();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
    };
  }, [open, currentStepIndex, updateTargetRect]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "ArrowRight" || e.key === "Enter") handleNext();
      else if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleNext, handlePrev, handleClose]);

  if (!open) return null;

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const spotlightRect = targetRect
    ? getTourSpotlightRect(targetRect, viewportWidth, viewportHeight)
    : null;

  return (
    <>
      <TourSpotlight
        maskRects={getTourMaskRects(targetRect, viewportWidth, viewportHeight)}
        spotlightRect={spotlightRect}
        onVeilClick={handleClose}
      />
      <TourCard
        step={step}
        currentStepIndex={currentStepIndex}
        cardRect={getTourCardRect(targetRect, step, viewportWidth, viewportHeight)}
        isLastStep={currentStepIndex === DEMO_TOUR_STEPS.length - 1}
        totalSteps={DEMO_TOUR_STEPS.length}
        lastLabel="结束演示"
        onClose={handleClose}
        onPrev={handlePrev}
        onNext={handleNext}
        onJumpTo={setCurrentStepIndex}
        onTryExample={() => {}}
      />
    </>
  );
}
