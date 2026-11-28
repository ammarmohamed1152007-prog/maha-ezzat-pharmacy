"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PlusCircle, Pencil, Trash2, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/types";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/EmptyState";

export default function AdminCategoriesPage() {
  const { t } = useI18n();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase.from("categories").select("*").order("sort_order");
    setCategories(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openNew = () => {
    setEditing(null);
    setNameAr("");
    setNameEn("");
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setNameAr(c.name_ar);
    setNameEn(c.name_en);
    setModalOpen(true);
  };

  const save = async () => {
    if (!nameAr.trim() || !nameEn.trim()) return;
    const supabase = createClient();
    if (editing) {
      const { error } = await supabase
        .from("categories")
        .update({ name_ar: nameAr.trim(), name_en: nameEn.trim() })
        .eq("id", editing.id);
      if (error) return toast.error(t("common.error"));
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({ name_ar: nameAr.trim(), name_en: nameEn.trim(), sort_order: categories.length + 1 });
      if (error) return toast.error(t("common.error"));
    }
    toast.success(t("admin.productSaved"));
    setModalOpen(false);
    load();
  };

  const toggleActive = async (c: Category) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("categories")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    if (error) return toast.error(t("common.error"));
    setCategories((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)));
  };

  const remove = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return toast.error(t("common.error"));
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setConfirmId(null);
    toast.success(t("admin.productDeleted"));
  };

  const filtered = categories.filter(
    (c) =>
      !query.trim() ||
      c.name_ar.toLowerCase().includes(query.toLowerCase()) ||
      c.name_en.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AdminShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold text-ink-900">{t("admin.categories")}</h1>
        <button
          onClick={openNew}
          className="flex items-center justify-center gap-2 rounded-full bg-teal-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" />
          {t("admin.addCategory")}
        </button>
      </div>

      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-full border border-teal-100 bg-white py-2.5 text-sm outline-none focus:border-teal-700 rtl:pr-9 rtl:pl-4 ltr:pl-9 ltr:pr-4"
        />
      </div>

      {loading ? (
        <p className="text-sm text-ink-500">{t("common.loading")}</p>
      ) : filtered.length === 0 ? (
        <EmptyState title={t("admin.noProducts")} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <div key={c.id} className="rounded-card border border-teal-100 bg-white p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-ink-900">{c.name_ar}</p>
                  <p className="text-sm text-ink-500">{c.name_en}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="rounded-full p-1.5 text-teal-800 hover:bg-teal-50">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setConfirmId(c.id)} className="rounded-full p-1.5 text-maroon-700 hover:bg-maroon-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <button
                onClick={() => toggleActive(c)}
                className={`mt-3 rounded-full px-2.5 py-1 text-xs font-bold ${
                  c.is_active ? "bg-green-50 text-green-700" : "bg-ink-100 text-ink-500"
                }`}
              >
                {c.is_active ? t("admin.active") : t("admin.inactive")}
              </button>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-card bg-white p-6">
            <h2 className="mb-4 font-display text-base font-bold text-ink-900">
              {editing ? t("admin.editCategory") : t("admin.addCategory")}
            </h2>
            <div className="mb-3">
              <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.categoryName_ar")}</label>
              <input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                dir="rtl"
                className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
              />
            </div>
            <div className="mb-5">
              <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.categoryName_en")}</label>
              <input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-teal-200 px-5 py-2 text-sm font-bold text-teal-900"
              >
                {t("admin.cancel")}
              </button>
              <button onClick={save} className="rounded-full bg-teal-900 px-5 py-2 text-sm font-bold text-white">
                {t("common.save")}
              </button>
            </div>
          </div>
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
              <button onClick={() => remove(confirmId)} className="rounded-full bg-maroon-700 px-5 py-2 text-sm font-bold text-white">
                {t("admin.delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
