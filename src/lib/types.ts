export type Locale = "ar" | "en";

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
  price: number;
  category_id: string | null;
  image_url: string | null;
  manufacturer: string | null;
  active_ingredient: string | null;
  is_available: boolean;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
}

export interface CartItem {
  id: string; // product id
  name_ar: string;
  name_en: string;
  price: number;
  image_url: string | null;
  quantity: number;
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
}
