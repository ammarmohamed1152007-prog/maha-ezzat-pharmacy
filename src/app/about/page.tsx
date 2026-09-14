"use client";

import Image from "next/image";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useSettings } from "@/lib/SettingsProvider";

export default function AboutPage() {
  const { t, field } = useI18n();
  const settings = useSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 text-center">
      <Image
        src="/logo.jpeg"
        alt={field(settings, "pharmacy_name")}
        width={110}
        height={110}
        className="mx-auto mb-6 rounded-full"
      />
      <h1 className="font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">
        {t("about.title")}
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-500">
        {t("about.body")}
      </p>
    </div>
  );
}
