import { cookies } from "next/headers";
import {
  LOCALE_STORAGE_KEY,
  parseLocalePreference,
  resolveLocalePreference,
} from "@/lib/i18n/preference";
import type { LocaleCode } from "@/lib/i18n/locale";

/** Resolved locale for SSR（cookie → 默认中文）。只有后来显式选过英文才用英文，系统语言排第一也不抢首屏。 */
export async function getServerLocale(): Promise<LocaleCode> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_STORAGE_KEY)?.value;
  const preference = parseLocalePreference(
    raw ? decodeURIComponent(raw) : null,
  );
  if (preference === "system") {
    return "zh-CN";
  }
  return resolveLocalePreference(preference);
}
