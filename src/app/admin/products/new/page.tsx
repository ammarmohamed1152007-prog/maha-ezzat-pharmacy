"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import AdminShell from "@/components/admin/AdminShell";
import ProductForm from "@/components/admin/ProductForm";

export default function NewProductPage() {
  const { t } = useI18n();

  return (
    <AdminShell>
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("admin.addProduct")}</h1>
      <ProductForm />
    </AdminShell>
  );
}
