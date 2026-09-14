"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div className="flex items-center rounded-full border border-teal-100 bg-teal-50/60 p-0.5 text-xs font-bold">
      <button
        onClick={() => setLocale("ar")}
        className={`rounded-full px-2.5 py-1 transition ${
          locale === "ar" ? "bg-teal-900 text-white" : "text-ink-500"
        }`}
      >
        AR
      </button>
      <button
        onClick={() => setLocale("en")}
        className={`rounded-full px-2.5 py-1 transition ${
          locale === "en" ? "bg-teal-900 text-white" : "text-ink-500"
        }`}
      >
        EN
      </button>
    </div>
  );
}
