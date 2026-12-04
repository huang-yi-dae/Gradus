import { expect, test } from "bun:test";

import {
  AUTHORITY_LABEL_CONFIG,
  FRESHNESS_CONFIG,
  URL_STATUS_CONFIG,
  type ResourceIconName,
} from "./resource-display";

const ICON_KEYS = new Set<ResourceIconName>([
  "check",
  "arrow-up-right",
  "lock",
  "x",
  "clock",
  "circle",
  "sparkles",
  "history",
  "shield-check",
  "building",
  "users",
  "pen-line",
  "circle-help",
]);

test("资源状态只保存语义图标键", () => {
  for (const config of Object.values(URL_STATUS_CONFIG)) {
    expect(ICON_KEYS.has(config.icon)).toBe(true);
    expect(config.icon).not.toMatch(/[✓✕↪◯⚪❓✍]/);
  }
});

test("新鲜度只保存语义图标键", () => {
  for (const config of Object.values(FRESHNESS_CONFIG)) {
    expect(ICON_KEYS.has(config.icon)).toBe(true);
  }
});

test("权威来源只保存语义图标键", () => {
  for (const config of Object.values(AUTHORITY_LABEL_CONFIG)) {
    expect(ICON_KEYS.has(config.icon)).toBe(true);
  }
});
