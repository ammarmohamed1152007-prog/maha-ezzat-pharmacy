"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Settings } from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/data";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminSettingsPage() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSettings(data);
        setLoading(false);
      });
  }, []);

  const field = (key: keyof Settings, label: string, dir: "rtl" | "ltr" = "ltr") => (
    <div>
      <label className="mb-1 block text-sm font-semibold text-ink-700">{label}</label>
      <input
        value={(settings[key] as string) ?? ""}
        onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
        dir={dir}
        className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
      />
    </div>
  );

  const save = async () => {
    setSaving(true);
    const supabase = createClient();
    const { id, ...rest } = settings;
    const { error } = await supabase.from("settings").update(rest).eq("id", 1);
    setSaving(false);
    if (error) return toast.error(t("common.error"));
    toast.success(t("admin.settingsSaved"));
  };

  if (loading) {
    return (
      <AdminShell>
        <p className="text-sm text-ink-500">{t("common.loading")}</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("admin.settings")}</h1>

      <div className="max-w-2xl space-y-5 rounded-card border border-teal-100 bg-white p-6">
        <h2 className="font-display text-base font-bold text-ink-900">{t("admin.pharmacyInfo")}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("pharmacy_name_ar", t("admin.productName_ar").replace("Product", "Pharmacy"), "rtl")}
          {field("pharmacy_name_en", "Pharmacy Name (English)")}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("phone_1", t("checkout.phone") + " 1")}
          {field("phone_2", t("checkout.phone") + " 2")}
        </div>

        {field("whatsapp_number", "WhatsApp (digits only, with country code)")}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("address_ar", t("checkout.address") + " (AR)", "rtl")}
          {field("address_en", t("checkout.address") + " (EN)")}
        </div>

        {field("opening_hours", t("footer.openingHours"))}
        {field("facebook_url", "Facebook URL")}
        {field("google_maps_url", "Google Maps URL")}

        <button
          onClick={save}
          disabled={saving}
          className="rounded-full bg-teal-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
        >
          {saving ? t("common.loading") : t("admin.saveSettings")}
        </button>
      </div>
    </AdminShell>
  );
}
