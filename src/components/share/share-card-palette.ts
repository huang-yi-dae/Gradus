import { BLOOM_CHROMATIC, PLAN_CHROMATIC, STATIC_TOKENS } from "@/lib/design-tokens";

/**
 * 分享卡的纸张色板。
 *
 * 证书与周报会被导出成图片、贴到站外，所以固定走浅色纸张，
 * 不读 CSS 变量：用户当前是暗色主题时，导出结果也不该变黑。
 * 取值全部来自设计令牌，六色层级复用时间色谱，避免每个模版自造色板。
 */
export const CARD = {
  paper: STATIC_TOKENS.bg,
  surface: STATIC_TOKENS.surface,
  soft: STATIC_TOKENS.soft,
  line: STATIC_TOKENS.line,
  ink: STATIC_TOKENS.ink,
  muted: STATIC_TOKENS.muted,
  subtle: STATIC_TOKENS.subtle,
  accent: STATIC_TOKENS.accent,
  accentSoft: STATIC_TOKENS.accentSoft,
  accentInk: STATIC_TOKENS.warning,
  done: STATIC_TOKENS.success,
  seal: PLAN_CHROMATIC.vermilion,
  jade: PLAN_CHROMATIC.jade,
  gold: PLAN_CHROMATIC.gold,
  ochre: PLAN_CHROMATIC.ochre,
  indigo: PLAN_CHROMATIC.indigo,
  bloom: BLOOM_CHROMATIC,
} as const;

export const CARD_SURFACE_STYLE = {
  width: 390,
  minHeight: 520,
  borderRadius: 20,
  border: `1px solid ${CARD.line}`,
  background: `linear-gradient(160deg, ${CARD.soft} 0%, ${CARD.surface} 66%)`,
  boxShadow: "0 20px 44px -30px rgba(17, 17, 17, 0.35)",
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
  position: "relative",
  color: CARD.ink,
} as const;
