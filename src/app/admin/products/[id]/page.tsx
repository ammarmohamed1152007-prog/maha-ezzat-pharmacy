"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import AdminShell from "@/components/admin/AdminShell";
import ProductForm from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => setProduct(data));
  }, [id]);

  return (
    <AdminShell>
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("admin.edit")}</h1>
      {product === undefined ? (
        <p className="text-sm text-ink-500">{t("common.loading")}</p>
      ) : product === null ? (
        <p className="text-sm text-ink-500">{t("product.notFound")}</p>
      ) : (
        <ProductForm initial={product} />
      )}
    </AdminShell>
  );
}
