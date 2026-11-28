"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCart } from "@/lib/CartProvider";
import { formatUnitLabel } from "@/lib/units";
import EmptyState from "@/components/EmptyState";

export default function CartPage() {
  const { t, field, locale } = useI18n();
  const { items, updateQuantity, removeItem, subtotal, totalItems } = useCart();

  if (items.length === 0) {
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("cart.title")}</h1>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-4 rounded-card border border-teal-100 bg-white p-3"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-teal-50">
                {item.image_url ? (
                  <Image src={item.image_url} alt={field(item, "name")} fill className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-teal-200">
                    <ImageOff className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <Link href={`/product/${item.id}`} className="line-clamp-2 text-sm font-bold text-ink-900 hover:text-teal-800">
                  {field(item, "name")}
                </Link>
                <p className="mt-1 text-xs text-ink-500">
                  {item.price} {t("common.egp")} {t("cart.each")} ·{" "}
                  <span className="font-semibold text-teal-800">
                    {formatUnitLabel(item.purchase_unit, item.quantity, locale)}
                  </span>
                </p>

                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-teal-200">
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center text-teal-900"
                      aria-label="decrease"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center text-teal-900"
                      aria-label="increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="font-display text-sm font-extrabold text-teal-900">
                    {(item.price * item.quantity).toFixed(0)} {t("common.egp")}
                  </span>
                </div>
              </div>

              <button
                onClick={() => removeItem(item.key)}
                aria-label={t("cart.remove")}
                className="shrink-0 rounded-full p-2 text-maroon-700 hover:bg-maroon-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-4 rounded-card border border-teal-100 bg-white p-5">
          <div className="flex justify-between text-sm text-ink-700">
            <span>{t("cart.items")}</span>
            <span className="font-bold">{totalItems}</span>
          </div>
          <div className="flex justify-between text-sm text-ink-700">
            <span>{t("cart.subtotal")}</span>
            <span className="font-bold">{subtotal.toFixed(0)} {t("common.egp")}</span>
          </div>
          <div className="border-t border-teal-100 pt-3 flex justify-between font-display text-base font-extrabold text-teal-900">
            <span>{t("cart.total")}</span>
            <span>{subtotal.toFixed(0)} {t("common.egp")}</span>
          </div>
          <Link
            href="/checkout"
            className="block rounded-full bg-teal-900 py-3 text-center text-sm font-bold text-white transition hover:bg-teal-800"
          >
            {t("cart.proceedToCheckout")}
          </Link>
          <Link
            href="/shop"
            className="block text-center text-sm font-semibold text-teal-800 hover:underline"
          >
            {t("cart.continueShopping")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
