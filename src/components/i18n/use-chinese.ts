"use client";

import { useTranslation } from "react-i18next";
import { normalizeLocale } from "@/lib/i18n/locale";

export function useChinese() {
  const { i18n } = useTranslation();
  return normalizeLocale(i18n.resolvedLanguage || i18n.language) === "zh-CN";
}
