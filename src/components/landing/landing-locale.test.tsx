import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { LandingHero } from "./hero";

function renderHero(locale: "zh-CN" | "en-US") {
  const instance = i18n.cloneInstance({ lng: locale });
  return renderToStaticMarkup(<I18nextProvider i18n={instance}><LandingHero /></I18nextProvider>);
}

test("落地页只出中文：中文偏好下没有英文眉题与英文预览标签", () => {
  const html = renderHero("zh-CN");
  expect(html).not.toContain("NEW GOAL");
  expect(html).not.toContain("面向自主学习者的 AI 学习任务规划器");
  expect(html).toContain("新目标");
  expect(html).toContain("开始规划我的目标");
});

test("落地页只出中文：英文偏好也不会回落成英文文案", () => {
  const html = renderHero("en-US");
  expect(html).not.toContain("NEW GOAL");
  expect(html).not.toContain("BYOK");
  expect(html).toContain("新目标");
  expect(html).toContain("开始规划我的目标");
  expect(html).toContain("第 1 阶");
});
