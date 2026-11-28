"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, SearchX } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { fetchCategories, fetchVisibleProducts } from "@/lib/data";
import type { Category, Product } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";
import EmptyState from "@/components/EmptyState";

type SortKey = "newest" | "price_asc" | "price_desc" | "name_az";

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><ProductGridSkeleton count={9} /></div>}>
      <ShopPageInner />
    </Suspense>
  );
}

function ShopPageInner() {
  const { t, field, locale } = useI18n();
  const router = useRouter();
  const params = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [query, setQuery] = useState(params.get("q") ?? "");
  const [categoryId, setCategoryId] = useState(params.get("category") ?? "");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [priceCeiling, setPriceCeiling] = useState<number>(0);
  const [sort, setSort] = useState<SortKey>("newest");

  useEffect(() => {
    // Fetched independently (not via Promise.all): if the products
    // fetch fails for any reason, it must not prevent categories —
    // which succeeded on their own — from ever reaching state.
    fetchCategories()
      .then(setCategories)
      .catch(() => {});

    fetchVisibleProducts()
      .then((prods) => {
        setProducts(prods);
        const highest = prods.reduce((m, p) => Math.max(m, p.price), 0);
        setPriceCeiling(highest || 1000);
        setMaxPrice(highest || 1000);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setQuery(params.get("q") ?? "");
    setCategoryId(params.get("category") ?? "");
  }, [params]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) || p.name_en.toLowerCase().includes(q)
      );
    }
    if (categoryId) {
      list = list.filter((p) => p.category_id === categoryId);
    }
    if (availableOnly) {
      list = list.filter((p) => p.is_available);
    }
    list = list.filter((p) => p.price <= maxPrice);

    switch (sort) {
      case "price_asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "name_az":
        list.sort((a, b) =>
          (locale === "ar" ? a.name_ar : a.name_en).localeCompare(
            locale === "ar" ? b.name_ar : b.name_en
          )
        );
        break;
      default:
        list.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }
    return list;
  }, [products, query, categoryId, availableOnly, maxPrice, sort, locale]);

  const clearFilters = () => {
    setQuery("");
    setCategoryId("");
    setAvailableOnly(false);
    setMaxPrice(priceCeiling);
    router.push("/shop");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">{t("shop.title")}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-full border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-900 md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("shop.filters")}
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-semibold text-ink-700 outline-none focus:border-teal-700"
          >
            <option value="newest">{t("shop.sortNewest")}</option>
            <option value="price_asc">{t("shop.sortPriceLow")}</option>
            <option value="price_desc">{t("shop.sortPriceHigh")}</option>
            <option value="name_az">{t("shop.sortNameAz")}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr]">
        {/* Filters sidebar */}
        <aside className={`${filtersOpen ? "block" : "hidden"} md:block`}>
          <div className="space-y-6 rounded-card border border-teal-100 bg-white p-5">
            <div>
              <h3 className="mb-2 text-sm font-bold text-ink-900">{t("shop.allCategories")}</h3>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => setCategoryId("")}
                  className={`rounded-lg px-2.5 py-1.5 text-start text-sm ${
                    categoryId === "" ? "bg-teal-900 text-white" : "text-ink-700 hover:bg-teal-50"
                  }`}
                >
                  {t("shop.allCategories")}
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategoryId(c.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-start text-sm ${
                      categoryId === c.id ? "bg-teal-900 text-white" : "text-ink-700 hover:bg-teal-50"
                    }`}
                  >
                    {field(c, "name")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-ink-900">{t("shop.availability")}</h3>
              <label className="flex items-center gap-2 text-sm text-ink-700">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-800"
                />
                {t("shop.availableOnly")}
              </label>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-ink-900">{t("shop.priceRange")}</h3>
              <input
                type="range"
                min={0}
                max={priceCeiling}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-teal-800"
              />
              <div className="mt-1 text-xs font-semibold text-ink-500">
                0 – {maxPrice} {t("common.egp")}
              </div>
            </div>

            <button
              onClick={clearFilters}
              className="w-full rounded-full border border-teal-200 py-2 text-sm font-bold text-teal-900 hover:bg-teal-50"
            >
              {t("shop.clearFilters")}
            </button>
          </div>
        </aside>

        {/* Results */}
        <div>
          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title={t("shop.noResults")}
              body={t("shop.noResultsBody")}
              action={
                <button
                  onClick={clearFilters}
                  className="rounded-full bg-teal-900 px-5 py-2 text-sm font-bold text-white hover:bg-teal-800"
                >
                  {t("shop.clearFilters")}
                </button>
              }
            />
          ) : (
            <>
              <p className="mb-4 text-sm font-semibold text-ink-500">
                {t("shop.resultsCount", { count: filtered.length })}
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
