import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { LandingHero } from "./hero";

function renderHero(locale: "zh-CN" | "en-US") {
  const instance = i18n.cloneInstance({ lng: locale });
  return renderToStaticMarkup(<I18nextProvider i18n={instance}><LandingHero /></I18nextProvider>);
}

test("Chinese landing hero removes the subtitle and localizes navigation and preview labels", () => {
  const html = renderHero("zh-CN");
  expect(html).not.toContain("面向自主学习者的 AI 学习任务规划器");
  expect(html).not.toContain("NEW GOAL");
  expect(html).toContain("新目标");
  expect(html).toContain("开始规划我的目标");
});

test("English mode retains the existing hero copy and preview labels", () => {
  const html = renderHero("en-US");
  expect(html).toContain("面向自主学习者的 AI 学习任务规划器");
  expect(html).toContain("NEW GOAL");
});
