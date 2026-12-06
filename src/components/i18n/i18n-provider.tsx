"use client";

import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import i18n, { applyStoredLocalePreference, type LocaleCode } from "@/i18n";

export function I18nProvider({ children, initialLocale }: { children: React.ReactNode; initialLocale: LocaleCode }) {
  const [instance] = useState(() => i18n.cloneInstance({ lng: initialLocale }));
  useEffect(() => {
    const syncLanguage = (language: string) => void instance.changeLanguage(language);
    i18n.on("languageChanged", syncLanguage);
    void applyStoredLocalePreference();
    return () => { i18n.off("languageChanged", syncLanguage); };
  }, [instance]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}
