import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type IncomingProduct = {
  external_id: string;
  barcode?: string | null;
  name_ar: string;
  name_en?: string | null;
  price: number;
  stock: number;
  active?: boolean;
};

function authorized(request: Request, expected: string) {
  const provided = request.headers.get("x-pharmafly-sync-token") ?? "";
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validProduct(p: IncomingProduct) {
  return typeof p.external_id === "string" && p.external_id.trim().length > 0 &&
    typeof p.name_ar === "string" && p.name_ar.trim().length > 0 &&
    Number.isFinite(p.price) && p.price >= 0 &&
    Number.isInteger(p.stock) && p.stock >= 0 &&
    (p.barcode == null || typeof p.barcode === "string") &&
    (p.name_en == null || typeof p.name_en === "string") &&
    (p.active == null || typeof p.active === "boolean");
}

export async function POST(request: Request) {
  const token = process.env.PHARMAFLY_SYNC_TOKEN;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!token || !supabaseUrl || !serviceKey) {
    return Response.json({ error: "Sync is not configured yet." }, { status: 503 });
  }
  if (!authorized(request, token)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { products?: IncomingProduct[]; source?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const products = body.products;
  if (!Array.isArray(products) || products.length === 0 || products.length > 1500) {
    return Response.json({ error: "products must contain 1–1500 records" }, { status: 400 });
  }
  if (products.some((p) => !validProduct(p))) {
    return Response.json({ error: "One or more products have invalid fields" }, { status: 400 });
  }
  const ids = products.map((p) => p.external_id.trim());
  if (new Set(ids).size !== ids.length) {
    return Response.json({ error: "Duplicate external IDs in request" }, { status: 400 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const p of products) {
    const id = p.external_id.trim();
    const stock = p.stock;
    const active = p.active !== false;
    const base = {
      name_ar: p.name_ar.trim(),
      name_en: (p.name_en?.trim() || p.name_ar.trim()),
      price: p.price,
      barcode: p.barcode?.trim() || null,
      stock_quantity: stock,
      is_available: active && stock > 0,
      is_visible: active,
      inventory_source: "PharmaFly local export",
      inventory_synced_at: new Date().toISOString(),
    };

    const { data: existing, error: lookupError } = await supabase
      .from("products").select("id").eq("pharmafly_external_id", id).maybeSingle();
    if (lookupError) {
      errors.push(`ID ${id}: lookup failed`);
      continue;
    }

    if (existing) {
      const { error } = await supabase.from("products").update(base).eq("id", existing.id);
      if (error) errors.push(`ID ${id}: update failed`);
      else updated++;
    } else {
      const { error } = await supabase.from("products").insert({
        ...base,
        pharmafly_external_id: id,
        description_ar: null,
        description_en: null,
        category_id: null,
        image_url: null,
        manufacturer: null,
        active_ingredient: null,
        dosage_form: "other",
        can_sell_by_strip: false,
        strips_per_box: 1,
      });
      if (error) errors.push(`ID ${id}: insert failed`);
      else created++;
    }
  }

  const status = errors.length === 0 ? "success" : (created + updated > 0 ? "partial" : "failed");
  const message = errors.length ? errors.slice(0, 20).join("; ") : "Sync completed";
  await supabase.from("pharmafly_sync_runs").insert({
    source: body.source?.slice(0, 80) || "local_csv_agent",
    status,
    received_count: products.length,
    created_count: created,
    updated_count: updated,
    error_count: errors.length,
    message,
  });

  return Response.json({
    status,
    received: products.length,
    created,
    updated,
    errors: errors.length,
    error_details: errors.slice(0, 20),
  }, { status: errors.length ? 207 : 200 });
}
