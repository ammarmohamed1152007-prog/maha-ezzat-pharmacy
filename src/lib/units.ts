import type { Locale, PurchaseUnit } from "@/lib/types";

/**
 * Renders "2 boxes" / "3 strips" / "2 علبة" / "3 شرائط" — kept in one
 * place so the cart, checkout summary, and WhatsApp message can never
 * drift out of sync with each other.
 */
export function formatUnitLabel(unit: PurchaseUnit, quantity: number, locale: Locale): string {
  if (locale === "ar") {
    return unit === "strip" ? (quantity === 1 ? "شريط" : "شرائط") : "علبة";
  }
  if (unit === "strip") return quantity === 1 ? "strip" : "strips";
  return quantity === 1 ? "box" : "boxes";
}
