"use client";

import Link from "next/link";
import Image from "next/image";
import { Phone, MessageCircle, MapPin, Facebook, Clock } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useSettings } from "@/lib/SettingsProvider";

export default function Footer() {
  const { t, field } = useI18n();
  const settings = useSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-teal-100 bg-teal-950 text-teal-50">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Image
              src="/logo.jpeg"
              alt={field(settings, "pharmacy_name")}
              width={40}
              height={40}
              className="rounded-full"
            />
            <span className="font-display text-base font-bold">
              {field(settings, "pharmacy_name")}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-teal-100/80">
            {field(settings, "address")}
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold text-teal-200">{t("footer.quickLinks")}</h3>
          <ul className="space-y-2 text-sm text-teal-100/80">
            <li><Link href="/" className="hover:text-white">{t("nav.home")}</Link></li>
            <li><Link href="/shop" className="hover:text-white">{t("nav.shop")}</Link></li>
            <li><Link href="/about" className="hover:text-white">{t("nav.about")}</Link></li>
            <li><Link href="/contact" className="hover:text-white">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold text-teal-200">{t("footer.contactUs")}</h3>
          <ul className="space-y-2 text-sm text-teal-100/80">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" />
              <a href={`tel:${settings.phone_1}`} className="hover:text-white">{settings.phone_1}</a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 shrink-0" />
              <a
                href={`https://wa.me/${settings.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                {settings.phone_2}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              <span>{settings.opening_hours}</span>
            </li>
            {settings.google_maps_url && (
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {t("contact.viewOnMap")}
                </a>
              </li>
            )}
            {settings.facebook_url && (
              <li className="flex items-center gap-2">
                <Facebook className="h-4 w-4 shrink-0" />
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {t("contact.followUs")}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold text-teal-200">{t("footer.disclaimerTitle")}</h3>
          <p className="text-xs leading-relaxed text-teal-100/70">{t("footer.disclaimer")}</p>
        </div>
      </div>

      <div className="border-t border-teal-800/60 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs text-teal-100/60 sm:flex-row">
          <span>
            © {year} {field(settings, "pharmacy_name")}. {t("footer.rights")}
          </span>
          <Link href="/admin/login" className="text-teal-100/40 hover:text-teal-100/80">
            {t("nav.adminLogin")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
