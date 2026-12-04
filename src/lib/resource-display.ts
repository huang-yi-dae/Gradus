import type { UrlStatus, FreshnessLevel, ResourceValidation } from "./resource-validator";

// ─── 前端展示辅助 ─────────────────────────────────────────────────────────

export type ResourceIconName =
  | "check"
  | "arrow-up-right"
  | "lock"
  | "x"
  | "clock"
  | "circle"
  | "sparkles"
  | "history"
  | "shield-check"
  | "building"
  | "users"
  | "pen-line"
  | "circle-help";

export interface StatusBadgeConfig {
  icon: ResourceIconName;
  label: string;
  color: string;
  bg: string;
  border: string;
  /** 是否阻止用户点击（404/dead 时显示警告） */
  warn: boolean;
}

export const URL_STATUS_CONFIG: Record<UrlStatus, StatusBadgeConfig> = {
  ok:             { icon: "check", label: "可访问",  color: "var(--success)", bg: "var(--success-soft)",  border: "var(--success)",  warn: false },
  redirect:       { icon: "arrow-up-right", label: "跳转", color: "var(--text-2)", bg: "var(--cream-light)", border: "var(--bd-field)", warn: false },
  login_required: { icon: "lock", label: "需登录",  color: "var(--warning)", bg: "var(--warning-soft)", border: "var(--accent-deep)", warn: false },
  not_found:      { icon: "x", label: "404",     color: "var(--error)", bg: "var(--error-soft)",  border: "var(--error)", warn: true  },
  dead:           { icon: "x", label: "无法访问", color: "var(--error)", bg: "var(--error-soft)",  border: "var(--error)", warn: true  },
  timeout:        { icon: "clock", label: "超时",    color: "var(--text-3)", bg: "var(--cream-light)", border: "var(--bd-check)", warn: false },
  unchecked:      { icon: "circle", label: "搜索词",  color: "var(--text-2)", bg: "var(--cream)", border: "var(--accent-deep)", warn: false },
};

export const FRESHNESS_CONFIG: Record<FreshnessLevel, { icon: ResourceIconName; label: string; color: string }> = {
  high:    { icon: "sparkles", label: "近期更新",  color: "var(--success)" },
  medium:  { icon: "clock", label: "1-3年前",   color: "var(--warning)" },
  low:     { icon: "history", label: "3年以上",   color: "var(--error)" },
  unknown: { icon: "circle", label: "时间未知",  color: "var(--text-3)" },
};

export const AUTHORITY_LABEL_CONFIG: Record<ResourceValidation["authority_label"], { icon: ResourceIconName; label: string }> = {
  official:  { icon: "shield-check", label: "官方" },
  platform:  { icon: "building", label: "平台" },
  community: { icon: "users", label: "社区" },
  blog:      { icon: "pen-line", label: "博客" },
  unknown:   { icon: "circle-help", label: "未知" },
};
