"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, CheckCircle2, XCircle, Tags, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminDashboardPage() {
  const { t, field } = useI18n();
  const [stats, setStats] = useState({ total: 0, available: 0, outOfStock: 0, categories: 0 });
  const [recent, setRecent] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const [{ data: products }, { count: catCount }] = await Promise.all([
        supabase.from("products").select("*, categories(*)").order("created_at", { ascending: false }),
        supabase.from("categories").select("*", { count: "exact", head: true }),
      ]);
      const list = products ?? [];
      setStats({
        total: list.length,
        available: list.filter((p) => p.is_available).length,
        outOfStock: list.filter((p) => !p.is_available).length,
        categories: catCount ?? 0,
      });
      setRecent(list.slice(0, 5));
      setLoading(false);
    })();
  }, []);

  const cards = [
    { label: t("admin.totalProducts"), value: stats.total, Icon: Package, color: "text-teal-800 bg-teal-50" },
    { label: t("admin.availableProducts"), value: stats.available, Icon: CheckCircle2, color: "text-green-700 bg-green-50" },
    { label: t("admin.outOfStockProducts"), value: stats.outOfStock, Icon: XCircle, color: "text-maroon-700 bg-maroon-100" },
    { label: t("admin.totalCategories"), value: stats.categories, Icon: Tags, color: "text-teal-800 bg-teal-50" },
  ];

  return (
    <AdminShell>
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("admin.dashboard")}</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-card border border-teal-100 bg-white p-5">
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${c.color}`}>
              <c.Icon className="h-5 w-5" />
            </div>
            <p className="font-display text-2xl font-extrabold text-ink-900">
              {loading ? "…" : c.value}
            </p>
            <p className="text-xs font-semibold text-ink-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-card border border-teal-100 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink-900">{t("admin.recentProducts")}</h2>
          <Link href="/admin/products" className="text-sm font-bold text-teal-800 hover:underline">
            {t("admin.products")}
          </Link>
        </div>
        <div className="divide-y divide-teal-100">
          {recent.map((p) => (
            <Link
              key={p.id}
              href={`/admin/products/${p.id}`}
              className="flex items-center gap-3 py-3 hover:bg-teal-50/40"
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-teal-50">
                {p.image_url ? (
                  <Image src={p.image_url} alt={field(p, "name")} fill className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-teal-200">
                    <ImageOff className="h-4 w-4" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">{field(p, "name")}</p>
                <p className="text-xs text-ink-500">{p.price} {t("common.egp")}</p>
              </div>
            </Link>
          ))}
          {!loading && recent.length === 0 && (
            <p className="py-6 text-center text-sm text-ink-500">{t("admin.noProducts")}</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
