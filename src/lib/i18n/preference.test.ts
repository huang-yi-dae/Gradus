import { expect, test } from "bun:test";
import { detectSystemLocale, parseLocalePreference } from "./preference";

test("中文优先：系统语言以英文开头时仍返回中文", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { language: "en-US", languages: ["en-US", "en", "zh-CN"] },
  });
  try {
    expect(detectSystemLocale()).toBe("zh-CN");
    expect(parseLocalePreference(undefined)).toBe("system");
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
});
