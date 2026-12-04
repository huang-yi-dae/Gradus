import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { TourCard } from "./tour-card";
import { TOUR_STEPS } from "./tour-steps";

test("新手引导步骤图标使用当前暖纸底强调色", () => {
  const markup = renderToStaticMarkup(
    <TourCard
      step={TOUR_STEPS[0]}
      currentStepIndex={0}
      cardRect={{ top: 0, left: 0, width: 380, centered: false }}
      isLastStep={false}
      onClose={() => {}}
      onPrev={() => {}}
      onNext={() => {}}
      onJumpTo={() => {}}
      onTryExample={() => {}}
    />,
  );

  expect(markup).toContain("bg-error-soft");
  expect(markup).toContain("text-error");
  expect(markup).not.toContain("bg-accent-soft");
  expect(markup).not.toContain("text-accent-ink");
  expect(markup).toContain('width="20"');
  expect(markup).toContain('width="16"');
  expect(markup).not.toContain('width="18"');
  expect(markup).not.toContain('width="15"');
  expect(markup).not.toContain('width="13"');
});

test("新手引导组件不再使用旧黄色表面 Token", () => {
  const files = ["tour-card.tsx", "tour-spotlight.tsx", "onboarding-tour.tsx", "tour-steps.ts"];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    expect(source).not.toContain("bg-accent-soft");
    expect(source).not.toContain("text-accent-ink");
  }
});
