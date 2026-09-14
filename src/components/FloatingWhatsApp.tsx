"use client";

import { MessageCircle } from "lucide-react";
import { useSettings } from "@/lib/SettingsProvider";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function FloatingWhatsApp() {
  const settings = useSettings();
  const { t } = useI18n();
  const href = `https://wa.me/${settings.whatsapp_number}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("contact.whatsappUs")}
      className="fixed bottom-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 active:scale-95 rtl:left-5 ltr:right-5"
    >
      <MessageCircle className="h-7 w-7" fill="white" strokeWidth={0} />
    </a>
  );
}
