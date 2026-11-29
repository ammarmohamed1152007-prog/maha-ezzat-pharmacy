"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowLeft, ShieldCheck, Store, Wallet, FileText, Sparkles, Tag } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useSettings } from "@/lib/SettingsProvider";
import { fetchCategories, fetchVisibleProducts, fetchActiveOffers } from "@/lib/data";
import type { Category, Product, Offer } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";

export default function HomePage() {
  const { t, field, dir } = useI18n();
  const settings = useSettings();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  useEffect(() => {
    // Fetched independently (not via Promise.all): if the products
    // fetch fails for any reason, it must not prevent categories —
    // which succeeded on their own — from ever reaching state.
    fetchCategories()
      .then(setCategories)
      .catch(() => {});

    fetchActiveOffers().then(setOffers).catch(() => {});

    fetchVisibleProducts()
      .then((prods) => setProducts(prods.slice(0, 8)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50 to-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
          <div className="order-2 text-center md:order-1 md:text-start">
            <p className="mb-2 text-sm font-bold text-teal-700">{t("hero.welcome")}</p>
            <h1 className="font-display text-3xl font-extrabold leading-tight text-teal-950 sm:text-4xl md:text-5xl">
              {field(settings, "pharmacy_name")}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-ink-500 md:mx-0">
              {t("hero.tagline")}
            </p>
            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row md:justify-start justify-center">
              <Link
                href="/shop"
                className="flex items-center gap-2 rounded-full bg-teal-900 px-7 py-3 text-sm font-bold text-white shadow-card transition hover:bg-teal-800"
              >
                {t("hero.cta")}
                <Arrow className="h-4 w-4" />
              </Link>
              <a
                href="#categories"
                className="rounded-full border border-teal-800 px-7 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50"
              >
                {t("hero.browseCategories")}
              </a>
            </div>
          </div>
          <div className="order-1 flex justify-center md:order-2">
            <div className="relative flex h-56 w-56 items-center justify-center rounded-full bg-white shadow-card sm:h-72 sm:w-72">
              <Image
                src="/logo.jpeg"
                alt={field(settings, "pharmacy_name")}
                width={280}
                height={280}
                className="h-[85%] w-[85%] rounded-full object-cover"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active offers */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6" aria-label={t("offers.sectionTitle")}>
          <div className="mb-5 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Sparkles className="h-5 w-5" /></span>
            <div><h2 className="font-display text-xl font-extrabold text-ink-900">{t("offers.sectionTitle")}</h2><p className="text-xs text-ink-500">{t("offers.sectionSubtitle")}</p></div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {offers.map((offer) => {
              const title = dir === "rtl" ? offer.title_ar : (offer.title_en || offer.title_ar);
              const description = dir === "rtl" ? offer.description_ar : (offer.description_en || offer.description_ar);
              const badge = dir === "rtl" ? offer.badge_ar : (offer.badge_en || offer.badge_ar);
              return <Link key={offer.id} href={offer.link_url || "/shop"} className="group relative isolate flex flex-col overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lg">
                {offer.image_url && <div className="flex h-[min(70vh,520px)] min-h-56 w-full items-center justify-center overflow-hidden bg-slate-50 p-4"><img src={offer.image_url} alt="" className="h-auto w-auto max-h-full max-w-full object-contain transition duration-300" /></div>}
                <div className="relative z-10 flex w-full flex-col items-start justify-center gap-3 bg-gradient-to-br from-amber-50 via-white to-rose-50 p-6">
                  {badge && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-white shadow-sm"><Tag className="h-3 w-3" />{badge}</span>}
                  <h3 className="font-display text-xl font-extrabold leading-snug text-teal-950 sm:text-2xl">{title}</h3>
                  {description && <p className="max-w-md text-sm leading-6 text-ink-600">{description}</p>}
                  <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-teal-900 px-5 py-2.5 text-xs font-bold text-white transition group-hover:bg-teal-800">{t("offers.explore")}<Arrow className="h-3.5 w-3.5" /></span>
                </div>
              </Link>;
            })}
          </div>
        </section>
      )}
      {/* Prescription upload banner */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <Link
          href="/prescription"
          className="flex flex-col items-center gap-4 rounded-card border border-maroon-100 bg-maroon-700 px-6 py-6 text-center text-white transition hover:bg-maroon-800 sm:flex-row sm:text-start"
        >
          <FileText className="h-9 w-9 shrink-0" />
          <div className="flex-1">
            <p className="font-display text-base font-bold">{t("prescription.navLabel")}</p>
            <p className="mt-0.5 text-sm text-white/85">{t("prescription.intro")}</p>
          </div>
          <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-maroon-700">
            {t("prescription.navLabel")}
          </span>
        </Link>
      </section>

      {/* Why order from us */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { Icon: ShieldCheck, title: t("home.why1Title"), body: t("home.why1Body") },
            { Icon: Store, title: t("home.why2Title"), body: t("home.why2Body") },
            { Icon: Wallet, title: t("home.why3Title"), body: t("home.why3Body") },
          ].map(({ Icon, title, body }) => (
            <div key={title} className="rounded-card border border-teal-100 bg-white p-5 shadow-card">
              <Icon className="h-6 w-6 text-teal-800" />
              <h3 className="mt-3 font-display text-sm font-bold text-ink-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-500">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h2 className="mb-5 font-display text-xl font-bold text-ink-900">
          {t("home.shopByCategory")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.id}`}
              className="flex items-center justify-center rounded-card border border-teal-100 bg-teal-50/50 px-3 py-5 text-center text-xs font-bold text-teal-900 transition hover:border-teal-700 hover:bg-teal-50"
            >
              {field(cat, "name")}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink-900">
            {t("home.featuredProducts")}
          </h2>
          <Link href="/shop" className="text-sm font-bold text-teal-800 hover:underline">
            {t("home.viewAll")}
          </Link>
        </div>
        {loading ? (
          <ProductGridSkeleton />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
