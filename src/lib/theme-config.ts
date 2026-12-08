// 拾级 Gradus 主题配置 —— 只有两档：六色时间色谱的奶油本色，和它的暗面对位。
// 色值真源在 src/app/globals.css 的 :root / .dark；这里仅用于风格预览与
// 文案展示，不再向 <html> 写内联变量（避免与样式表打架）。

export type ThemeId = "cream" | "ink";

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  nameEn: string;
  tagline: string;
  bg: string;
  surface: string;
  soft: string;
  line: string;
  ink: string;
  muted: string;
  subtle?: string;
  accent: string;
  secondaryAccent: string;
  cardBg: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  previewGradient: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  cream: {
    id: "cream",
    name: "拾级奶油 (Cream)",
    nameEn: "Gradus Cream",
    tagline: "暖奶油底 · 近黑文字 · 时间色谱点缀",
    bg: "#F5F2EA",
    surface: "#FFFFFF",
    soft: "#FAF8F3",
    line: "#E6E1D3",
    ink: "#111111",
    muted: "#5E5B53",
    subtle: "#6E6B62",
    accent: "#F5C518",
    secondaryAccent: "#3A3833",
    cardBg: "#FFFFFF",
    border: "#E6E1D3",
    badgeBg: "rgba(245, 197, 24, 0.16)",
    badgeText: "#7A5F00",
    previewGradient: "linear-gradient(135deg, #F5F2EA 0%, #FAF8F3 100%)",
  },
  ink: {
    id: "ink",
    name: "拾级墨黑 (Ink)",
    nameEn: "Gradus Ink",
    tagline: "暖炭纸面 · 奶油文字 · 同一套时间色谱",
    bg: "#12100D",
    surface: "#1C1915",
    soft: "#1C1915",
    line: "#332E26",
    ink: "#F3EEE3",
    muted: "rgba(243, 238, 227, 0.74)",
    subtle: "rgba(243, 238, 227, 0.56)",
    accent: "#F5C518",
    secondaryAccent: "#8FB4A7",
    cardBg: "#1C1915",
    border: "#332E26",
    badgeBg: "rgba(245, 197, 24, 0.14)",
    badgeText: "#F0D06A",
    previewGradient: "linear-gradient(135deg, #12100D 0%, #1C1915 100%)",
  },
};

/**
 * 历史主题 → 现两档的迁移映射。
 * 早期的 linear / 林间青绿 / 静海蓝 / 晨雾玫瑰 已随六色色谱收口下线，
 * 存着这些值的浏览器一律回到奶油本色，避免落到没有样式块的主题 id 上。
 */
export function normalizeThemeId(raw: string | null | undefined): ThemeId {
  if (raw === "ink" || raw === "linear") return "ink";
  return "cream";
}
