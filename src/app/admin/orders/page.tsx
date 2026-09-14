"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import type { OrderStatus } from "@/lib/types";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/EmptyState";

interface OrderRow {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  notes: string | null;
  total: number;
  status: OrderStatus;
  created_at: string;
  order_items: { product_name: string; unit_price: number; quantity: number; line_total: number }[];
}

const STATUSES: OrderStatus[] = ["new", "confirmed", "preparing", "ready", "delivered", "cancelled"];

const STATUS_COLORS: Record<OrderStatus, string> = {
  new: "bg-teal-50 text-teal-800",
  confirmed: "bg-blue-50 text-blue-700",
  preparing: "bg-yellow-50 text-yellow-700",
  ready: "bg-purple-50 text-purple-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-maroon-100 text-maroon-700",
};

export default function AdminOrdersPage() {
  const { t } = useI18n();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    setOrders((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: OrderStatus) => {
    const supabase = createClient();
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) return toast.error(t("common.error"));
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  return (
    <AdminShell>
      <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-900">{t("admin.orders")}</h1>

      {loading ? (
        <p className="text-sm text-ink-500">{t("common.loading")}</p>
      ) : orders.length === 0 ? (
        <EmptyState title={t("admin.noOrders")} />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="rounded-card border border-teal-100 bg-white p-4">
              <button
                onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 text-start"
              >
                <div>
                  <p className="font-semibold text-ink-900">{o.customer_name}</p>
                  <p className="text-xs text-ink-500">{o.customer_phone}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-teal-900">
                    {o.total} {t("common.egp")}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_COLORS[o.status]}`}>
                    {o.status}
                  </span>
                  <span className="text-xs text-ink-400">
                    {new Date(o.created_at).toLocaleDateString()}
                  </span>
                </div>
              </button>

              {expanded === o.id && (
                <div className="mt-4 space-y-3 border-t border-teal-100 pt-4">
                  <p className="text-sm text-ink-700">
                    <strong>{t("checkout.address")}:</strong> {o.customer_address}
                  </p>
                  {o.notes && (
                    <p className="text-sm text-ink-700">
                      <strong>{t("checkout.notes")}:</strong> {o.notes}
                    </p>
                  )}
                  <ul className="divide-y divide-teal-100 rounded-lg border border-teal-100">
                    {o.order_items.map((it, idx) => (
                      <li key={idx} className="flex justify-between px-3 py-2 text-sm">
                        <span>{it.product_name} × {it.quantity}</span>
                        <span className="font-semibold">{it.line_total} {t("common.egp")}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={() => updateStatus(o.id, s)}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          o.status === s ? "bg-teal-900 text-white" : "border border-teal-200 text-ink-700"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
