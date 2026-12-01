"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useState } from "react";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Tags,
  BadgePercent,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Link2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function AdminShell({ children }: { children: ReactNode }) {
  const { t, dir } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const nav = [
    { href: "/admin/dashboard", label: t("admin.dashboard"), Icon: LayoutDashboard },
    { href: "/admin/products", label: t("admin.products"), Icon: Package },
    { href: "/admin/products/new", label: t("admin.addProduct"), Icon: PlusCircle },
    { href: "/admin/categories", label: t("admin.categories"), Icon: Tags },
    { href: "/admin/offers", label: t("admin.offers"), Icon: BadgePercent },
    { href: "/admin/orders", label: t("admin.orders"), Icon: ClipboardList },
    { href: "/admin/integrations/pharmafly", label: t("admin.pharmaflySync"), Icon: Link2 },
    { href: "/admin/settings", label: t("admin.settings"), Icon: Settings },
  ];

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 py-5">
        <Image src="/logo.jpeg" alt="logo" width={34} height={34} className="rounded-full" />
        <span className="font-display text-sm font-bold text-white">{t("admin.dashboard")}</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                active ? "bg-teal-700 text-white" : "text-teal-100/80 hover:bg-teal-900/60"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 px-3 pb-5">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-teal-100/80 hover:bg-teal-900/60"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {t("admin.backToSite")}
        </Link>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-maroon-100 hover:bg-maroon-800/40"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {t("admin.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ink-100/40">
      <aside className="hidden w-64 shrink-0 bg-teal-950 md:block">{SidebarContent}</aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className={`absolute top-0 h-full w-64 bg-teal-950 ${dir === "rtl" ? "right-0" : "left-0"}`}>
            {SidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1">
        <div className="flex items-center justify-between border-b border-teal-100 bg-white px-4 py-3 md:hidden">
          <span className="font-display text-sm font-bold text-teal-900">{t("admin.dashboard")}</span>
          <button onClick={() => setOpen(true)} aria-label="menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
