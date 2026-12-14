import { normalizeLocale, type LocaleCode } from "@/lib/i18n/locale";

export const LOCALE_STORAGE_KEY = "gradus.locale.v1";

export type LocalePreference = LocaleCode | "system";

export function detectSystemLocale(): LocaleCode {
  // 产品中文优先：只有用户显式选过英文才用英文。Chrome 里 Accept-Language 排在中文前面
  // 是常见设置（例如 [en-US, en, zh-CN]），如果按浏览器顺序首屏就会切成 en-US，
  // 与服务端默认中文产生水合不一致，英文眉题和装饰副标题也会跟着出现。
  return "zh-CN";
}

export function parseLocalePreference(raw: string | null | undefined): LocalePreference {
  if (!raw) return "system";
  if (raw === "system") return "system";
  return normalizeLocale(raw) ?? "system";
}

export function resolveLocalePreference(preference: LocalePreference): LocaleCode {
  return preference === "system" ? detectSystemLocale() : preference;
}

function getBrowserStorage(): Storage | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

/** Read preference from localStorage (client only). */
export function getLocalePreference(): LocalePreference {
  const storage = getBrowserStorage();
  if (!storage) return "system";
  return parseLocalePreference(storage.getItem(LOCALE_STORAGE_KEY));
}

export function persistLocalePreference(preference: LocalePreference): void {
  getBrowserStorage()?.setItem(LOCALE_STORAGE_KEY, preference);
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_STORAGE_KEY}=${encodeURIComponent(preference)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  }
}
