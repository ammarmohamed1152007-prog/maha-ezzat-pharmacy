"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, ImageOff } from "lucide-react";
import type { Product } from "@/lib/types";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCart } from "@/lib/CartProvider";

export default function ProductCard({ product }: { product: Product }) {
  const { t, field } = useI18n();
  const { addItem } = useCart();
  // Strip-enabled products require an explicit unit choice before
  // adding to cart, so the quick "Add to Cart" button turns into an
  // inline Box/Strip choice instead of adding immediately.
  const [choosingUnit, setChoosingUnit] = useState(false);

  return (
    <div className="group flex flex-col overflow-hidden rounded-card border border-teal-100 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/product/${product.id}`} className="relative block aspect-square overflow-hidden bg-teal-50">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={field(product, "name")}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-teal-200">
            <ImageOff className="h-10 w-10" />
          </div>
        )}
        {!product.is_available && (
          <span className="absolute top-2 rtl:right-2 ltr:left-2 rounded-full bg-maroon-700 px-2.5 py-1 text-[11px] font-bold text-white">
            {t("product.outOfStock")}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        {product.categories && (
          <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">
            {field(product.categories, "name")}
          </span>
        )}
        <Link href={`/product/${product.id}`} className="line-clamp-2 text-sm font-bold text-ink-900 hover:text-teal-800">
          {field(product, "name")}
        </Link>
        <span className="text-[11px] font-semibold text-ink-500">{t(`product.form_${product.dosage_form || "tablet"}`)}</span>
        {(product.description_ar || product.description_en) && (
          <p className="line-clamp-2 text-xs text-ink-500">{field(product, "description")}</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-base font-extrabold text-teal-900">
            {t("product.fullBox")}: {product.price} <span className="text-xs font-semibold">{t("common.egp")}</span>
            {product.can_sell_by_strip && product.strip_price !== null && <span className="block text-xs font-semibold text-ink-500">{t("product.strip")}: {product.strip_price ?? "—"} {t("common.egp")}</span>}
          </span>
        </div>

        {choosingUnit ? (
          <div className="mt-1 flex gap-1.5">
            <button
              onClick={() => {
                addItem(product, 1, "box");
                setChoosingUnit(false);
              }}
              className="flex-1 rounded-full bg-teal-900 py-2 text-[11px] font-bold text-white hover:bg-teal-800"
            >
              {t("product.fullBox")}
            </button>
            <button
              onClick={() => {
                addItem(product, 1, "strip");
                setChoosingUnit(false);
              }}
              className="flex-1 rounded-full border border-teal-800 py-2 text-[11px] font-bold text-teal-900 hover:bg-teal-50"
            >
              {t("product.strip")}
            </button>
          </div>
        ) : (
          <button
            onClick={() =>
              product.can_sell_by_strip && product.strip_price !== null ? setChoosingUnit(true) : addItem(product, 1, "box")
            }
            disabled={!product.is_available}
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-full bg-teal-900 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-300"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {t("product.addToCart")}
          </button>
        )}
      </div>
    </div>
  );
}
