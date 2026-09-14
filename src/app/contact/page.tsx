"use client";

import { Phone, MessageCircle, MapPin, Facebook, Clock } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useSettings } from "@/lib/SettingsProvider";

export default function ContactPage() {
  const { t, field } = useI18n();
  const settings = useSettings();

  const cards = [
    {
      Icon: Phone,
      label: t("contact.callUs"),
      value: settings.phone_1,
      href: `tel:${settings.phone_1}`,
    },
    {
      Icon: MessageCircle,
      label: t("contact.whatsappUs"),
      value: settings.phone_2,
      href: `https://wa.me/${settings.whatsapp_number}`,
    },
    settings.google_maps_url
      ? {
          Icon: MapPin,
          label: t("contact.viewOnMap"),
          value: field(settings, "address"),
          href: settings.google_maps_url,
        }
      : null,
    settings.facebook_url
      ? {
          Icon: Facebook,
          label: t("contact.followUs"),
          value: "Facebook",
          href: settings.facebook_url,
        }
      : null,
  ].filter(Boolean) as { Icon: any; label: string; value: string; href: string }[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="mb-2 font-display text-2xl font-extrabold text-ink-900">{t("contact.title")}</h1>
      <p className="mb-8 text-sm text-ink-500">{t("contact.getInTouch")}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <a
            key={c.label}
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-card border border-teal-100 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800">
              <c.Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-700">{c.label}</p>
              <p className="truncate text-sm font-semibold text-ink-900">{c.value}</p>
            </div>
          </a>
        ))}

        <div className="flex items-center gap-4 rounded-card border border-teal-100 bg-white p-5 sm:col-span-2">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-teal-700">{t("footer.openingHours")}</p>
            <p className="text-sm font-semibold text-ink-900">{settings.opening_hours}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
