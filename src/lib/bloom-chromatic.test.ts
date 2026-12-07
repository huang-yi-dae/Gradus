import { expect, test } from "bun:test";

import { BLOOM_CHROMATIC_TEXT, BLOOM_CHROMATIC_TEXT_DARK, BLOOM_CHROMATIC_TEXT_LIGHT, bloomChromaticText } from "@/lib/design-tokens";

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("层级文字色在浅色面上满足 WCAG 4.5:1", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const color = BLOOM_CHROMATIC_TEXT_LIGHT[level];
    expect(contrast(color, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, "#F5F2EA")).toBeGreaterThanOrEqual(4.5);
  }
});

test("层级文字色在深色面上满足 WCAG 4.5:1", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const color = BLOOM_CHROMATIC_TEXT_DARK[level];
    expect(contrast(color, "#17150F")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, "#0E0D0B")).toBeGreaterThanOrEqual(4.5);
  }
});

test("层级文字色助手会把越界层级夹到边界", () => {
  expect(bloomChromaticText(0)).toBe(BLOOM_CHROMATIC_TEXT[1]);
  expect(bloomChromaticText(99)).toBe(BLOOM_CHROMATIC_TEXT[6]);
});
