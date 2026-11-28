"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import { Search, Pencil, Trash2, Eye, EyeOff, ImageOff, PlusCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/EmptyState";

export default function AdminProductsPage() {
  const { t, field } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("products")
      .select("*, categories(*)")
      .order("created_at", { ascending: false });
    setProducts(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) => p.name_ar.toLowerCase().includes(q) || p.name_en.toLowerCase().includes(q)
    );
  }, [products, query]);

  const toggleField = async (id: string, field: "is_visible" | "is_available", value: boolean) => {
    const supabase = createClient();
    const { error } = await supabase.from("products").update({ [field]: value }).eq("id", id);
    if (error) {
      toast.error(t("common.error"));
      return;
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const deleteProduct = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast.error(t("common.error"));
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    toast.success(t("admin.productDeleted"));
    setConfirmId(null);
  };

  return (
    <AdminShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">{t("admin.products")}</h1>
        <Link
          href="/admin/products/new"
          className="flex items-center justify-center gap-2 rounded-full bg-teal-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" />
          {t("admin.addProduct")}
        </Link>
      </div>

      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("admin.searchProducts")}
          className="w-full rounded-full border border-teal-100 bg-white py-2.5 text-sm outline-none focus:border-teal-700 rtl:pr-9 rtl:pl-4 ltr:pl-9 ltr:pr-4"
        />
      </div>

      {loading ? (
        <p className="text-sm text-ink-500">{t("common.loading")}</p>
      ) : filtered.length === 0 ? (
        <EmptyState title={t("admin.noProducts")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-teal-100 bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-teal-100 text-start text-xs font-bold uppercase text-ink-500">
                <th className="px-4 py-3 text-start">{t("admin.productName_en")}</th>
                <th className="px-4 py-3 text-start">{t("product.category")}</th>
                <th className="px-4 py-3 text-start">{t("product.price")}</th>
                <th className="px-4 py-3 text-start">{t("admin.stripSaleColumn")}</th>
                <th className="px-4 py-3 text-start">{t("admin.status")}</th>
                <th className="px-4 py-3 text-start">{t("product.available")}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-teal-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-teal-50/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-teal-50">
                        {p.image_url ? (
                          <Image src={p.image_url} alt={field(p, "name")} fill className="object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-teal-200">
                            <ImageOff className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <span className="max-w-[220px] truncate font-semibold text-ink-900">
                        {field(p, "name")}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {p.categories ? field(p.categories, "name") : "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink-900">
                    <div>{t("product.fullBox")}: {p.price} {t("common.egp")}</div>
                    {p.can_sell_by_strip && p.strip_price !== null && <div className="text-xs text-ink-500">{t("product.strip")}: {p.strip_price ?? "—"} {t("common.egp")} · {p.strips_per_box} {t("product.stripsPerBox")}</div>}
                    <div className="text-xs text-ink-500">{t(`product.form_${p.dosage_form || "tablet"}`)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        p.can_sell_by_strip ? "bg-teal-50 text-teal-800" : "bg-ink-100 text-ink-500"
                      }`}
                    >
                      {p.can_sell_by_strip && p.strip_price !== null ? t("admin.stripAvailable") : p.can_sell_by_strip ? t("admin.stripPriceMissing") : t("admin.boxOnly")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleField(p.id, "is_visible", !p.is_visible)}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        p.is_visible ? "bg-teal-50 text-teal-800" : "bg-ink-100 text-ink-500"
                      }`}
                    >
                      {p.is_visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {p.is_visible ? t("admin.visible") : t("admin.hidden")}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleField(p.id, "is_available", !p.is_available)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        p.is_available ? "bg-green-50 text-green-700" : "bg-maroon-100 text-maroon-700"
                      }`}
                    >
                      {p.is_available ? t("product.available") : t("product.outOfStock")}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="rounded-full p-2 text-teal-800 hover:bg-teal-50"
                        aria-label={t("admin.edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => setConfirmId(p.id)}
                        className="rounded-full p-2 text-maroon-700 hover:bg-maroon-100"
                        aria-label={t("admin.delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-card bg-white p-6 text-center">
            <p className="mb-5 text-sm text-ink-700">{t("admin.confirmDelete")}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setConfirmId(null)}
                className="rounded-full border border-teal-200 px-5 py-2 text-sm font-bold text-teal-900"
              >
                {t("admin.cancel")}
              </button>
              <button
                onClick={() => deleteProduct(confirmId)}
                className="rounded-full bg-maroon-700 px-5 py-2 text-sm font-bold text-white"
              >
                {t("admin.delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
