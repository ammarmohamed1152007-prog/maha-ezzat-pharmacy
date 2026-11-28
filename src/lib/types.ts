export type Locale = "ar" | "en";
export type PurchaseUnit = "box" | "strip";
export type DosageForm = "tablet" | "capsule" | "suppository" | "effervescent" | "syrup" | "suspension" | "drops" | "eye_drops" | "ear_drops" | "nasal_drops" | "spray" | "inhaler" | "injection" | "ampoule" | "vial" | "cream" | "ointment" | "gel" | "lotion" | "shampoo" | "conditioner" | "soap" | "cleanser" | "sunscreen" | "powder" | "sachet" | "granules" | "solution" | "mouthwash" | "toothpaste" | "deodorant" | "perfume" | "body_splash" | "patch" | "enema" | "medical_device" | "bandage" | "other";

export interface Category {
  id: string;
  name_ar: string;
  name_en: string;
  is_active: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  name_ar: string;
  name_en: string;
  description_ar: string | null;
  description_en: string | null;
  price: number; // full box price
  strip_price: number | null;
  strips_per_box: number;
  dosage_form: DosageForm;
  category_id: string | null;
  image_url: string | null;
  manufacturer: string | null;
  active_ingredient: string | null;
  is_available: boolean;
  is_visible: boolean;
  can_sell_by_strip: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
}

export interface CartItem {
  key: string; // unique per product+unit combo: `${product id}::${purchase_unit}`
  id: string; // product id
  name_ar: string;
  name_en: string;
  price: number;
  image_url: string | null;
  quantity: number;
  purchase_unit: PurchaseUnit;
}

export interface Settings {
  id: number;
  pharmacy_name_ar: string;
  pharmacy_name_en: string;
  phone_1: string;
  phone_2: string;
  whatsapp_number: string;
  address_ar: string;
  address_en: string;
  opening_hours: string;
  facebook_url: string | null;
  google_maps_url: string | null;
}

export type OrderStatus =
  | "new"
  | "confirmed"
  | "preparing"
  | "ready"
  | "delivered"
  | "cancelled";

export interface OrderItemInput {
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  purchase_unit: PurchaseUnit;
}

export interface Offer {
  id: string; title_ar: string; title_en: string; description_ar: string | null; description_en: string | null;
  badge_ar: string | null; badge_en: string | null; image_url: string | null; link_url: string;
  is_active: boolean; starts_at: string | null; ends_at: string | null; sort_order: number;
  created_at: string; updated_at: string;
}
