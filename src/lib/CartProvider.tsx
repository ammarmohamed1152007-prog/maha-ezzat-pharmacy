"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import toast from "react-hot-toast";
import type { CartItem, Product, PurchaseUnit } from "@/lib/types";
import { useI18n } from "@/lib/i18n/I18nProvider";

const STORAGE_KEY = "mep_cart";

function cartKey(productId: string, unit: PurchaseUnit) {
  return `${productId}::${unit}`;
}

// Carts saved before the strip/box feature existed have items with no
// `purchase_unit` or `key` field. Treat those as "box" (their only
// possible meaning at the time) instead of discarding the customer's
// cart on their next visit.
function normalizeStoredItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: any) => {
    const purchase_unit: PurchaseUnit = item.purchase_unit === "strip" ? "strip" : "box";
    return {
      ...item,
      purchase_unit,
      key: item.key ?? cartKey(item.id, purchase_unit),
    } as CartItem;
  });
}

interface CartContextValue {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, purchaseUnit?: PurchaseUnit) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(normalizeStoredItems(JSON.parse(raw)));
    } catch {
      // corrupted cart data — start fresh rather than crash
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = (product: Product, quantity = 1, purchaseUnit: PurchaseUnit = "box") => {
    const key = cartKey(product.id, purchaseUnit);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          key,
          id: product.id,
          name_ar: product.name_ar,
          name_en: product.name_en,
          price: purchaseUnit === "strip" ? Number(product.strip_price ?? 0) : product.price,
          image_url: product.image_url,
          quantity,
          purchase_unit: purchaseUnit,
        },
      ];
    });
    toast.success(t("product.addedToCart"));
  };

  const removeItem = (key: string) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) return removeItem(key);
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity * i.price, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
