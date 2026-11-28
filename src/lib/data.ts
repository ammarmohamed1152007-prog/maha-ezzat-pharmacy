import { createClient } from "@/lib/supabase/client";
import type { Category, Product, Settings, Offer } from "@/lib/types";

export async function fetchCategories(): Promise<Category[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchVisibleProducts(): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(*)")
    .eq("is_visible", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchProductById(id: string): Promise<Product | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(*)")
    .eq("id", id)
    .eq("is_visible", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchSettings(): Promise<Settings | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  pharmacy_name_ar: "صيدلية دكتورة مها عزت",
  pharmacy_name_en: "Maha Ezzat Pharmacy",
  phone_1: "01229142062",
  phone_2: "01022812015",
  whatsapp_number: "201022812015",
  address_ar: "كفر الدوار، كوم دفشو، عزبة القصر الأبيض",
  address_en: "Kafr El Dawar, Kom Dafsho, Ezbet El Kasr El Abyad, Egypt",
  opening_hours: "9:00 AM – 1:00 AM",
  facebook_url: "https://www.facebook.com/share/19PZ2FuFLu/",
  google_maps_url: "https://maps.app.goo.gl/2nwmMyKELHZh6RBq7?g_st=aw",
};


export async function fetchActiveOffers(): Promise<Offer[]> {
  const supabase = createClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase.from("offers").select("*").eq("is_active", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
