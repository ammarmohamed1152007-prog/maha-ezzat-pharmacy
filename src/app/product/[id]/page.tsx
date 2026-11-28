"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Minus, Plus, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCart } from "@/lib/CartProvider";
import { fetchProductById } from "@/lib/data";
import type { Product, PurchaseUnit } from "@/lib/types";
import EmptyState from "@/components/EmptyState";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, field, dir } = useI18n();
  const { addItem } = useCart();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState<PurchaseUnit>("box");
  const Arrow = dir === "rtl" ? ArrowRight : ArrowLeft;

  useEffect(() => {
    fetchProductById(id).then(setProduct).catch(() => setProduct(null));
  }, [id]);

  if (product === undefined) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid animate-pulse grid-cols-1 gap-8 md:grid-cols-2">
          <div className="skeleton aspect-square rounded-card" />
          <div className="space-y-3">
            <div className="skeleton h-6 w-2/3 rounded" />
            <div className="skeleton h-4 w-1/3 rounded" />
            <div className="skeleton h-24 w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (product === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title={t("product.notFound")}
          action={
            <Link href="/shop" className="rounded-full bg-teal-900 px-5 py-2 text-sm font-bold text-white">
              {t("product.backToShop")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <button
        onClick={() => router.push("/shop")}
        className="mb-6 flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline"
      >
        <Arrow className="h-4 w-4" />
        {t("product.backToShop")}
      </button>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-card border border-teal-100 bg-teal-50">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={field(product, "name")}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full items-center justify-center text-teal-200">
              <ImageOff className="h-16 w-16" />
            </div>
          )}
          {!product.is_available && (
            <span className="absolute top-3 rtl:right-3 ltr:left-3 rounded-full bg-maroon-700 px-3 py-1 text-xs font-bold text-white">
              {t("product.outOfStock")}
            </span>
          )}
        </div>

        <div>
          {product.categories && (
            <span className="text-xs font-bold uppercase tracking-wide text-teal-700">
              {field(product.categories, "name")}
            </span>
          )}
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">
            {field(product, "name")}
          </h1>
          <div className="mt-3 space-y-1 font-display text-xl font-extrabold text-teal-900">
            <p>{t("product.fullBox")}: {product.price} <span className="text-sm font-semibold">{t("common.egp")}</span></p>
            {product.can_sell_by_strip && product.strip_price !== null && <p className="text-base">{t("product.strip")}: {product.strip_price ?? "—"} <span className="text-sm font-semibold">{t("common.egp")}</span></p>}
            <p className="font-sans text-xs font-semibold text-ink-500">{t(`product.form_${product.dosage_form || "tablet"}`)}{product.can_sell_by_strip && product.strip_price !== null ? ` · ${product.strips_per_box} ${t("product.stripsPerBox")}` : ""}</p>
          </div>

          {(product.description_ar || product.description_en) && (
            <p className="mt-4 text-sm leading-relaxed text-ink-700">
              {field(product, "description")}
            </p>
          )}

          <dl className="mt-4 space-y-1.5 text-sm">
            {product.manufacturer && (
              <div className="flex gap-2">
                <dt className="font-semibold text-ink-500">{t("product.manufacturer")}:</dt>
                <dd className="text-ink-900">{product.manufacturer}</dd>
              </div>
            )}
            {product.active_ingredient && (
              <div className="flex gap-2">
                <dt className="font-semibold text-ink-500">{t("product.activeIngredient")}:</dt>
                <dd className="text-ink-900">{product.active_ingredient}</dd>
              </div>
            )}
          </dl>

          {product.can_sell_by_strip && product.strip_price !== null && (
            <div className="mt-6">
              <span className="mb-2 block text-sm font-bold text-ink-900">
                {t("product.purchaseType")}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setUnit("box")}
                  className={`rounded-full px-4 py-2 text-sm font-bold ${
                    unit === "box" ? "bg-teal-900 text-white" : "border border-teal-200 text-ink-700"
                  }`}
                >
                  {t("product.fullBox")}
                </button>
                <button
                  onClick={() => setUnit("strip")}
                  className={`rounded-full px-4 py-2 text-sm font-bold ${
                    unit === "strip" ? "bg-teal-900 text-white" : "border border-teal-200 text-ink-700"
                  }`}
                >
                  {t("product.strip")} · {product.strip_price ?? "—"} {t("common.egp")}
                </button>
              </div>
            </div>
          )}
          {(!product.can_sell_by_strip || product.strip_price === null) && (
            <p className="mt-6 text-sm font-semibold text-ink-500">
              {t("product.purchaseType")}: {t("product.fullBox")}
            </p>
          )}

          <div className="mt-4 flex items-center gap-4">
            <span className="text-sm font-bold text-ink-900">{t("product.quantity")}</span>
            <div className="flex items-center rounded-full border border-teal-200">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center text-teal-900"
                aria-label="decrease"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center text-teal-900"
                aria-label="increase"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            onClick={() => addItem(product, qty, product.can_sell_by_strip && product.strip_price !== null ? unit : "box")}
            disabled={!product.is_available}
            className="mt-6 w-full rounded-full bg-teal-900 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-300 sm:w-auto sm:px-10"
          >
            {t("product.addToCart")}
          </button>
        </div>
      </div>
    </div>
  );
}
