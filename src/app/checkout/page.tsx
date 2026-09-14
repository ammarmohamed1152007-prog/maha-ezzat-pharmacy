"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingBag, MessageCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCart } from "@/lib/CartProvider";
import { useSettings } from "@/lib/SettingsProvider";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { createClient } from "@/lib/supabase/client";
import EmptyState from "@/components/EmptyState";

interface FormState {
  name: string;
  phone: string;
  address: string;
  notes: string;
}

export default function CheckoutPage() {
  const { t, field, locale } = useI18n();
  const { items, subtotal, clearCart } = useCart();
  const settings = useSettings();
  const router = useRouter();

  const [form, setForm] = useState<FormState>({ name: "", phone: "", address: "", notes: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [step, setStep] = useState<"form" | "summary">("form");
  const [sending, setSending] = useState(false);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);

  if (items.length === 0 && !waUrl) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" />}
          title={t("cart.empty")}
          body={t("cart.emptyBody")}
          action={
            <Link href="/shop" className="rounded-full bg-teal-900 px-5 py-2 text-sm font-bold text-white">
              {t("cart.continueShopping")}
            </Link>
          }
        />
      </div>
    );
  }

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = t("checkout.requiredField");
    if (!form.phone.trim()) e.phone = t("checkout.requiredField");
    else if (!/^[\d+\s-]{7,20}$/.test(form.phone.trim())) e.phone = t("checkout.phoneInvalid");
    if (!form.address.trim()) e.address = t("checkout.requiredField");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goToSummary = (evt: React.FormEvent) => {
    evt.preventDefault();
    if (validate()) setStep("summary");
  };

  const saveOrderToDatabase = async () => {
    try {
      const supabase = createClient();
      const { data: order, error } = await supabase
        .from("orders")
        .insert({
          customer_name: form.name.trim(),
          customer_phone: form.phone.trim(),
          customer_address: form.address.trim(),
          notes: form.notes.trim() || null,
          total: subtotal,
          status: "new",
        })
        .select()
        .single();
      if (error || !order) throw error;

      const orderItems = items.map((i) => ({
        order_id: order.id,
        product_id: i.id,
        product_name: locale === "ar" ? i.name_ar : i.name_en,
        unit_price: i.price,
        quantity: i.quantity,
        line_total: i.price * i.quantity,
      }));
      const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
      if (itemsError) throw itemsError;
      setSaveNote(t("checkout.orderSaved"));
    } catch {
      setSaveNote(t("checkout.orderSaveFailed"));
    }
  };

  const sendOrder = async () => {
    setSending(true);
    await saveOrderToDatabase();

    const message = buildWhatsAppMessage({
      locale,
      pharmacyName: field(settings, "pharmacy_name"),
      customerName: form.name.trim(),
      customerPhone: form.phone.trim(),
      customerAddress: form.address.trim(),
      notes: form.notes,
      items,
      total: subtotal,
    });
    const url = buildWhatsAppUrl(settings.whatsapp_number, message);
    setWaUrl(url);

    const win = window.open(url, "_blank");
    if (win) {
      clearCart();
    }
    setSending(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("checkout.title")}</h1>

      {step === "form" && (
        <form onSubmit={goToSummary} className="space-y-5 rounded-card border border-teal-100 bg-white p-6">
          <h2 className="font-display text-base font-bold text-ink-900">{t("checkout.customerInfo")}</h2>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">{t("checkout.fullName")}</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none focus:border-teal-700 ${
                errors.name ? "border-maroon-600" : "border-teal-100"
              }`}
            />
            {errors.name && <p className="mt-1 text-xs text-maroon-700">{errors.name}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">{t("checkout.phone")}</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              type="tel"
              dir="ltr"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none focus:border-teal-700 ${
                errors.phone ? "border-maroon-600" : "border-teal-100"
              }`}
            />
            {errors.phone && <p className="mt-1 text-xs text-maroon-700">{errors.phone}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">{t("checkout.address")}</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={3}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none focus:border-teal-700 ${
                errors.address ? "border-maroon-600" : "border-teal-100"
              }`}
            />
            {errors.address && <p className="mt-1 text-xs text-maroon-700">{errors.address}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">{t("checkout.notes")}</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={t("checkout.notesPlaceholder")}
              rows={2}
              className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-teal-900 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            {t("checkout.orderSummary")}
          </button>
        </form>
      )}

      {step === "summary" && (
        <div className="space-y-5 rounded-card border border-teal-100 bg-white p-6">
          <h2 className="font-display text-base font-bold text-ink-900">{t("checkout.orderSummary")}</h2>

          <ul className="divide-y divide-teal-100">
            {items.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-ink-900">
                  {field(i, "name")} × {i.quantity}
                </span>
                <span className="font-semibold text-ink-700">
                  {(i.price * i.quantity).toFixed(0)} {t("common.egp")}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between border-t border-teal-100 pt-3 font-display text-base font-extrabold text-teal-900">
            <span>{t("cart.total")}</span>
            <span>{subtotal.toFixed(0)} {t("common.egp")}</span>
          </div>

          <div className="rounded-lg bg-teal-50/60 p-3.5 text-sm text-ink-700">
            <p><strong>{t("checkout.fullName")}:</strong> {form.name}</p>
            <p><strong>{t("checkout.phone")}:</strong> {form.phone}</p>
            <p><strong>{t("checkout.address")}:</strong> {form.address}</p>
            {form.notes && <p><strong>{t("checkout.notes")}:</strong> {form.notes}</p>}
          </div>

          {saveNote && <p className="text-xs text-ink-500">{saveNote}</p>}

          {!waUrl ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setStep("form")}
                className="rounded-full border border-teal-200 px-5 py-3 text-sm font-bold text-teal-900 hover:bg-teal-50"
              >
                {t("checkout.back")}
              </button>
              <button
                onClick={sendOrder}
                disabled={sending}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                {t("checkout.sendViaWhatsApp")}
              </button>
            </div>
          ) : (
            <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-4 text-sm text-ink-700">
              <p className="mb-3">
                {t("checkout.whatsappFallback")} {settings.phone_2}
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => clearCart()}
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                {t("checkout.openWhatsApp")}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
