"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BadgePercent, CalendarClock, Eye, EyeOff, Image as ImageIcon, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Offer } from "@/lib/types";

type OfferForm = {
  title_ar: string; title_en: string; description_ar: string; description_en: string;
  badge_ar: string; badge_en: string; image_url: string; link_url: string;
  is_active: boolean; starts_at: string; ends_at: string; sort_order: number;
};
const blank: OfferForm = {
  title_ar: "", title_en: "", description_ar: "", description_en: "", badge_ar: "عرض خاص",
  badge_en: "SPECIAL OFFER", image_url: "", link_url: "/shop", is_active: false,
  starts_at: "", ends_at: "", sort_order: 0,
};
const toLocalInput = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
};

export default function AdminOffersPage() {
  const { t, dir } = useI18n();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<OfferForm>(blank);

  const load = async () => {
    setLoading(true);
    const { data, error } = await createClient().from("offers").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (error) toast.error(t("common.error"));
    setOffers((data ?? []) as Offer[]);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const update = <K extends keyof OfferForm>(key: K, value: OfferForm[K]) => setForm((current) => ({ ...current, [key]: value }));
  const startEdit = (offer: Offer) => {
    setEditingId(offer.id);
    setForm({
      title_ar: offer.title_ar, title_en: offer.title_en ?? "",
      description_ar: offer.description_ar ?? "", description_en: offer.description_en ?? "",
      badge_ar: offer.badge_ar ?? "", badge_en: offer.badge_en ?? "",
      image_url: offer.image_url ?? "", link_url: offer.link_url || "/shop",
      is_active: offer.is_active, starts_at: toLocalInput(offer.starts_at), ends_at: toLocalInput(offer.ends_at),
      sort_order: offer.sort_order ?? 0,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => { setEditingId(null); setForm(blank); };

  const uploadOfferImage = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error(t("admin.fileTypeInvalid")); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error(t("admin.offerImageTooLarge")); return; }
    setUploadingImage(true);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `offers/${crypto.randomUUID()}.${extension}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("product-images").upload(path, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      update("image_url", data.publicUrl);
      toast.success(t("admin.offerImageUploaded"));
    } catch (error) {
      console.error("Offer image upload failed:", error);
      toast.error(t("common.error"));
    } finally { setUploadingImage(false); }
  };


  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title_ar.trim()) { toast.error(t("admin.offerTitleAr")); return; }
    if (form.image_url && !/^https?:\/\//i.test(form.image_url)) { toast.error(t("admin.fileTypeInvalid")); return; }
    if (form.starts_at && form.ends_at && new Date(form.ends_at) <= new Date(form.starts_at)) {
      toast.error(t("admin.offerEnds")); return;
    }
    setSaving(true);
    const payload = {
      ...form,
      title_ar: form.title_ar.trim(), title_en: form.title_en.trim(),
      description_ar: form.description_ar.trim() || null, description_en: form.description_en.trim() || null,
      badge_ar: form.badge_ar.trim() || null, badge_en: form.badge_en.trim() || null,
      image_url: form.image_url.trim() || null, link_url: form.link_url.trim() || "/shop",
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      sort_order: Number(form.sort_order) || 0,
    };
    const supabase = createClient();
    const result = editingId
      ? await supabase.from("offers").update(payload).eq("id", editingId)
      : await supabase.from("offers").insert(payload);
    setSaving(false);
    if (result.error) { toast.error(t("common.error")); return; }
    toast.success(t("admin.offerSaved"));
    reset();
    await load();
  };

  const toggleActive = async (offer: Offer) => {
    const { error } = await createClient().from("offers").update({ is_active: !offer.is_active }).eq("id", offer.id);
    if (error) { toast.error(t("common.error")); return; }
    setOffers((prev) => prev.map((item) => item.id === offer.id ? { ...item, is_active: !item.is_active } : item));
  };
  const remove = async (offer: Offer) => {
    if (!window.confirm(t("admin.offerConfirmDelete"))) return;
    const { error } = await createClient().from("offers").delete().eq("id", offer.id);
    if (error) { toast.error(t("common.error")); return; }
    setOffers((prev) => prev.filter((item) => item.id !== offer.id));
    if (editingId === offer.id) reset();
    toast.success(t("admin.offerDeleted"));
  };

  const inputClass = "w-full rounded-xl border border-teal-100 bg-white px-3.5 py-3 text-sm text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100";
  const labelClass = "mb-1.5 block text-xs font-bold text-ink-700";
  return (
    <AdminShell>
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><BadgePercent className="h-6 w-6" /></span>
        <div><h1 className="font-display text-2xl font-extrabold text-ink-900">{t("admin.offerManagement")}</h1><p className="mt-1 text-sm text-ink-500">{t("admin.offerLinkHint")}</p></div>
      </div>

      <form onSubmit={save} className="mb-8 overflow-hidden rounded-3xl border border-teal-100 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-teal-100 bg-gradient-to-l from-amber-50 to-white px-5 py-4">
          <h2 className="font-display text-lg font-extrabold text-teal-950">{editingId ? t("admin.editOffer") : t("admin.addOffer")}</h2>
          {editingId && <button type="button" onClick={reset} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-ink-500 hover:bg-ink-100"><X className="h-4 w-4" />{t("admin.cancel")}</button>}
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          <label><span className={labelClass}>{t("admin.offerTitleAr")} *</span><input required maxLength={120} className={inputClass} value={form.title_ar} onChange={(e) => update("title_ar", e.target.value)} placeholder="مثال: عروض العناية بالبشرة" /></label>
          <label><span className={labelClass}>{t("admin.offerTitleEn")}</span><input className={inputClass} value={form.title_en} onChange={(e) => update("title_en", e.target.value)} placeholder="Skincare special offers" /></label>
          <label><span className={labelClass}>{t("admin.offerDescriptionAr")}</span><textarea rows={3} className={inputClass} value={form.description_ar} onChange={(e) => update("description_ar", e.target.value)} /></label>
          <label><span className={labelClass}>{t("admin.offerDescriptionEn")}</span><textarea rows={3} dir="ltr" className={inputClass} value={form.description_en} onChange={(e) => update("description_en", e.target.value)} /></label>
          <label><span className={labelClass}>{t("admin.offerBadgeAr")}</span><input className={inputClass} value={form.badge_ar} onChange={(e) => update("badge_ar", e.target.value)} placeholder="خصم لفترة محدودة" /></label>
          <label><span className={labelClass}>{t("admin.offerBadgeEn")}</span><input dir="ltr" className={inputClass} value={form.badge_en} onChange={(e) => update("badge_en", e.target.value)} placeholder="LIMITED TIME" /></label>
          <div className="md:col-span-2">
  <span className={labelClass}>{t("admin.offerImage")}</span>
  <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/50 px-5 py-7 text-center transition hover:border-teal-500 hover:bg-teal-50 ${uploadingImage ? "pointer-events-none opacity-60" : ""}`}>
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-800 shadow-sm"><ImageIcon className="h-6 w-6" /></span>
    <span className="text-sm font-bold text-teal-950">{uploadingImage ? t("admin.offerImageUploading") : t("admin.offerImageChoose")}</span>
    <span className="text-xs text-ink-500">{t("admin.offerImageHint")}</span>
    <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="sr-only" disabled={uploadingImage} onChange={(e) => { void uploadOfferImage(e.target.files?.[0]); e.currentTarget.value = ""; }} />
  </label>
  {form.image_url && <button type="button" onClick={() => update("image_url", "")} className="mt-2 text-xs font-bold text-maroon-700 hover:underline">{t("admin.offerImageRemove")}</button>}
</div>
          <label className="md:col-span-2"><span className={labelClass}>{t("admin.offerLink")}</span><input dir="ltr" className={inputClass} value={form.link_url} onChange={(e) => update("link_url", e.target.value)} placeholder="/shop" /></label>
          <label><span className={labelClass}>{t("admin.offerStarts")}</span><input type="datetime-local" className={inputClass} value={form.starts_at} onChange={(e) => update("starts_at", e.target.value)} /></label>
          <label><span className={labelClass}>{t("admin.offerEnds")}</span><input type="datetime-local" className={inputClass} value={form.ends_at} onChange={(e) => update("ends_at", e.target.value)} /></label>
          <label><span className={labelClass}>{t("admin.offerSort")}</span><input type="number" min="0" className={inputClass} value={form.sort_order} onChange={(e) => update("sort_order", Number(e.target.value))} /></label>
          <label className="flex items-center gap-3 self-end rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3"><input type="checkbox" className="h-4 w-4 accent-teal-800" checked={form.is_active} onChange={(e) => update("is_active", e.target.checked)} /><span className="text-sm font-bold text-teal-950">{t("admin.offerActive")}</span></label>
        </div>
        {form.image_url && <div className="mx-5 mb-4 flex h-[min(70vh,520px)] min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-teal-100 bg-slate-50 p-4"><img src={form.image_url} alt="" className="h-auto w-auto max-h-full max-w-full object-contain" /></div>}
        <div className="flex justify-end border-t border-teal-100 bg-ink-100/30 px-5 py-4"><button disabled={saving} type="submit" className="flex items-center gap-2 rounded-full bg-teal-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? t("common.loading") : t("admin.offerSave")}</button></div>
      </form>

      <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-extrabold text-ink-900">{t("admin.offers")}</h2><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{offers.length}</span></div>
      {loading ? <p className="text-sm text-ink-500">{t("common.loading")}</p> : offers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-teal-200 bg-white px-6 py-12 text-center"><BadgePercent className="mx-auto mb-3 h-10 w-10 text-teal-300" /><p className="text-sm font-semibold text-ink-500">{t("admin.offerEmpty")}</p></div>
      ) : <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {offers.map((offer) => <article key={offer.id} className="overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-card">
          <div className="relative flex h-56 items-center justify-center overflow-hidden bg-slate-50 p-4">{offer.image_url ? <img src={offer.image_url} alt="" className="h-auto w-auto max-h-full max-w-full object-contain" /> : <div className="flex h-full items-center justify-center text-amber-500"><BadgePercent className="h-10 w-10" /></div>}
            <span className={`absolute top-3 rounded-full px-3 py-1 text-xs font-extrabold ${dir === "rtl" ? "right-3" : "left-3"} ${offer.is_active ? "bg-emerald-100 text-emerald-800" : "bg-ink-100 text-ink-600"}`}>{offer.is_active ? t("admin.visible") : t("admin.hidden")}</span>
          </div>
          <div className="p-4"><h3 className="font-bold text-ink-900">{offer.title_ar}</h3>{offer.title_en && <p dir="ltr" className="mt-1 text-xs text-ink-500">{offer.title_en}</p>}
            {(offer.starts_at || offer.ends_at) && <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-500"><CalendarClock className="h-3.5 w-3.5" />{offer.starts_at ? new Date(offer.starts_at).toLocaleString() : "—"} → {offer.ends_at ? new Date(offer.ends_at).toLocaleString() : "∞"}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => toggleActive(offer)} className="flex items-center gap-1 rounded-full border border-teal-100 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50">{offer.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{offer.is_active ? t("admin.hide") : t("admin.show")}</button>
              <button type="button" onClick={() => startEdit(offer)} className="flex items-center gap-1 rounded-full border border-teal-100 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50"><Pencil className="h-3.5 w-3.5" />{t("admin.edit")}</button>
              <button type="button" onClick={() => remove(offer)} className="flex items-center gap-1 rounded-full border border-maroon-100 px-3 py-2 text-xs font-bold text-maroon-700 hover:bg-maroon-50"><Trash2 className="h-3.5 w-3.5" />{t("admin.offerDelete")}</button>
            </div>
          </div>
        </article>)}
      </div>}
    </AdminShell>
  );
}
