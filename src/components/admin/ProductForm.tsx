"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import { UploadCloud, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface Props {
  initial?: Product;
}

export default function ProductForm({ initial }: Props) {
  const { t } = useI18n();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [nameAr, setNameAr] = useState(initial?.name_ar ?? "");
  const [nameEn, setNameEn] = useState(initial?.name_en ?? "");
  const [descAr, setDescAr] = useState(initial?.description_ar ?? "");
  const [descEn, setDescEn] = useState(initial?.description_en ?? "");
  const [price, setPrice] = useState(initial?.price?.toString() ?? "");
  const [stripPrice, setStripPrice] = useState(initial?.strip_price?.toString() ?? "");
  const [stripsPerBox, setStripsPerBox] = useState(initial?.strips_per_box?.toString() ?? "1");
  const [dosageForm, setDosageForm] = useState(initial?.dosage_form ?? "tablet");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [manufacturer, setManufacturer] = useState(initial?.manufacturer ?? "");
  const [activeIngredient, setActiveIngredient] = useState(initial?.active_ingredient ?? "");
  const [isAvailable, setIsAvailable] = useState(initial?.is_available ?? true);
  const [canSellByStrip, setCanSellByStrip] = useState(initial?.can_sell_by_strip ?? false);

  const [imagePreview, setImagePreview] = useState<string | null>(initial?.image_url ?? null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .then(({ data }) => setCategories(data ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error(t("admin.fileTypeInvalid"));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error(t("admin.fileTooLarge"));
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!nameAr.trim() || !nameEn.trim()) e.name = t("checkout.requiredField");
    if (!price || Number(price) < 0 || Number.isNaN(Number(price))) e.price = t("admin.priceMin");
    if (canSellByStrip && (!stripPrice || Number(stripPrice) <= 0 || Number.isNaN(Number(stripPrice)))) e.stripPrice = t("admin.stripPriceRequired");
    if (canSellByStrip && (!stripsPerBox || !Number.isInteger(Number(stripsPerBox)) || Number(stripsPerBox) < 1)) e.stripsPerBox = t("admin.stripsPerBoxRequired");
    if (!categoryId) e.category = t("admin.categoryRequired");
    if (!initial && !imageFile) e.image = t("admin.imageRequired");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return initial?.image_url ?? null;
    setUploading(true);
    const supabase = createClient();
    const ext = imageFile.name.split(".").pop();
    const path = `products/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("product-images").upload(path, imageFile, {
      cacheControl: "3600",
      upsert: false,
    });
    setUploading(false);
    if (error) {
      toast.error(t("common.error"));
      return null;
    }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    const imageUrl = await uploadImage();
    if (imageFile && !imageUrl) {
      setSaving(false);
      return;
    }

    const payload = {
      name_ar: nameAr.trim(),
      name_en: nameEn.trim(),
      description_ar: descAr.trim() || null,
      description_en: descEn.trim() || null,
      price: Number(price),
      strip_price: canSellByStrip ? Number(stripPrice) : (stripPrice ? Number(stripPrice) : null),
      strips_per_box: Math.max(1, Number(stripsPerBox) || 1),
      dosage_form: dosageForm,
      category_id: categoryId,
      manufacturer: manufacturer.trim() || null,
      active_ingredient: activeIngredient.trim() || null,
      is_available: isAvailable,
      can_sell_by_strip: canSellByStrip,
      image_url: imageUrl,
    };

    const supabase = createClient();
    const { error } = initial
      ? await supabase.from("products").update(payload).eq("id", initial.id)
      : await supabase.from("products").insert({ ...payload, is_visible: true });

    setSaving(false);

    if (error) {
      toast.error(t("common.error"));
      return;
    }

    toast.success(t("admin.productSaved"));
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-card border border-teal-100 bg-white p-6">
      {/* Image */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-ink-700">
          {t("admin.chooseImage")} <span className="text-maroon-700">*</span>
        </label>
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-card bg-teal-50">
            {imagePreview ? (
              <Image src={imagePreview} alt="preview" fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-teal-200">
                <ImageOff className="h-8 w-8" />
              </div>
            )}
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-teal-200 px-4 py-2.5 text-sm font-bold text-teal-900 hover:bg-teal-50">
            <UploadCloud className="h-4 w-4" />
            {imagePreview ? t("admin.changeImage") : t("admin.chooseImage")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
        </div>
        {errors.image && <p className="mt-1 text-xs text-maroon-700">{errors.image}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("admin.productName_ar")} <span className="text-maroon-700">*</span>
          </label>
          <input
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            dir="rtl"
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("admin.productName_en")} <span className="text-maroon-700">*</span>
          </label>
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            dir="ltr"
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
      </div>
      {errors.name && <p className="-mt-3 text-xs text-maroon-700">{errors.name}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.description_ar")}</label>
          <textarea
            value={descAr}
            onChange={(e) => setDescAr(e.target.value)}
            dir="rtl"
            rows={3}
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.description_en")}</label>
          <textarea
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            dir="ltr"
            rows={3}
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("product.price")} ({t("common.egp")}) <span className="text-maroon-700">*</span>
          </label>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            type="number"
            min={0}
            step="0.01"
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
          {errors.price && <p className="mt-1 text-xs text-maroon-700">{errors.price}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("product.category")} <span className="text-maroon-700">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-teal-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          >
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar} / {c.name_en}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-xs text-maroon-700">{errors.category}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.dosageForm")}</label>
          <select value={dosageForm} onChange={(e) => setDosageForm(e.target.value as typeof dosageForm)} className="w-full rounded-lg border border-teal-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-700">
            <option value="tablet">{t("product.form_tablet")}</option>
            <option value="capsule">{t("product.form_capsule")}</option>
            <option value="suppository">{t("product.form_suppository")}</option>
            <option value="effervescent">{t("product.form_effervescent")}</option>
            <option value="syrup">{t("product.form_syrup")}</option>
            <option value="suspension">{t("product.form_suspension")}</option>
            <option value="drops">{t("product.form_drops")}</option>
            <option value="eye_drops">{t("product.form_eye_drops")}</option>
            <option value="ear_drops">{t("product.form_ear_drops")}</option>
            <option value="nasal_drops">{t("product.form_nasal_drops")}</option>
            <option value="spray">{t("product.form_spray")}</option>
            <option value="inhaler">{t("product.form_inhaler")}</option>
            <option value="injection">{t("product.form_injection")}</option>
            <option value="ampoule">{t("product.form_ampoule")}</option>
            <option value="vial">{t("product.form_vial")}</option>
            <option value="cream">{t("product.form_cream")}</option>
            <option value="ointment">{t("product.form_ointment")}</option>
            <option value="gel">{t("product.form_gel")}</option>
            <option value="lotion">{t("product.form_lotion")}</option>
            <option value="shampoo">{t("product.form_shampoo")}</option>
            <option value="conditioner">{t("product.form_conditioner")}</option>
            <option value="soap">{t("product.form_soap")}</option>
            <option value="cleanser">{t("product.form_cleanser")}</option>
            <option value="sunscreen">{t("product.form_sunscreen")}</option>
            <option value="powder">{t("product.form_powder")}</option>
            <option value="sachet">{t("product.form_sachet")}</option>
            <option value="granules">{t("product.form_granules")}</option>
            <option value="solution">{t("product.form_solution")}</option>
            <option value="mouthwash">{t("product.form_mouthwash")}</option>
            <option value="toothpaste">{t("product.form_toothpaste")}</option>
            <option value="deodorant">{t("product.form_deodorant")}</option>
            <option value="perfume">{t("product.form_perfume")}</option>
            <option value="body_splash">{t("product.form_body_splash")}</option>
            <option value="patch">{t("product.form_patch")}</option>
            <option value="enema">{t("product.form_enema")}</option>
            <option value="medical_device">{t("product.form_medical_device")}</option>
            <option value="bandage">{t("product.form_bandage")}</option>
            <option value="other">{t("product.form_other")}</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.stripsPerBox")}</label>
          <input value={stripsPerBox} onChange={(e) => setStripsPerBox(e.target.value)} type="number" min="1" step="1" className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700" />
          {errors.stripsPerBox && <p className="mt-1 text-xs text-maroon-700">{errors.stripsPerBox}</p>}
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.stripPrice")} ({t("common.egp")})</label>
        <input value={stripPrice} onChange={(e) => setStripPrice(e.target.value)} type="number" min="0" step="0.01" className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700" />
        {errors.stripPrice && <p className="mt-1 text-xs text-maroon-700">{errors.stripPrice}</p>}
        <p className="mt-1 text-xs text-ink-500">{t("admin.stripPriceHint")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("product.manufacturer")} <span className="text-ink-300">({t("admin.optionalMark")})</span>
          </label>
          <input
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">
            {t("product.activeIngredient")} <span className="text-ink-300">({t("admin.optionalMark")})</span>
          </label>
          <input
            value={activeIngredient}
            onChange={(e) => setActiveIngredient(e.target.value)}
            className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-ink-700">{t("admin.status")}</label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setIsAvailable(true)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              isAvailable ? "bg-green-600 text-white" : "border border-teal-200 text-ink-700"
            }`}
          >
            {t("product.available")}
          </button>
          <button
            type="button"
            onClick={() => setIsAvailable(false)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              !isAvailable ? "bg-maroon-700 text-white" : "border border-teal-200 text-ink-700"
            }`}
          >
            {t("product.outOfStock")}
          </button>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-ink-700">
          {t("admin.canSellByStrip")}
        </label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setCanSellByStrip(true)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              canSellByStrip ? "bg-teal-900 text-white" : "border border-teal-200 text-ink-700"
            }`}
          >
            {t("common.yes")}
          </button>
          <button
            type="button"
            onClick={() => setCanSellByStrip(false)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              !canSellByStrip ? "bg-teal-900 text-white" : "border border-teal-200 text-ink-700"
            }`}
          >
            {t("common.no")}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-ink-500">{t("admin.canSellByStripHint")}</p>
      </div>

      <button
        type="submit"
        disabled={saving || uploading}
        className="w-full rounded-full bg-teal-900 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {uploading ? t("admin.uploading") : saving ? t("common.loading") : initial ? t("admin.saveChanges") : t("admin.publish")}
      </button>
    </form>
  );
}
