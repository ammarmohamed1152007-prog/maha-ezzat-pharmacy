"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Menu, X, FileText } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCart } from "@/lib/CartProvider";
import { useSettings } from "@/lib/SettingsProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Navbar() {
  const { t, field } = useI18n();
  const { totalItems } = useCart();
  const settings = useSettings();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const links = [
    { href: "/", label: t("nav.home") },
    { href: "/shop", label: t("nav.shop") },
    { href: "/about", label: t("nav.about") },
    { href: "/contact", label: t("nav.contact") },
  ];

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : "/shop");
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-teal-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image
            src="/logo.jpeg"
            alt={field(settings, "pharmacy_name")}
            width={42}
            height={42}
            className="rounded-full object-cover"
            priority
          />
          <span className="hidden font-display text-lg font-bold text-teal-900 sm:block">
            {field(settings, "pharmacy_name")}
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-semibold text-ink-700 transition hover:text-teal-800"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form
          onSubmit={submitSearch}
          className="mx-auto hidden max-w-sm flex-1 items-center md:flex"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder={t("nav.search")}
              className="w-full rounded-full border border-teal-100 bg-teal-50/60 py-2 text-sm outline-none placeholder:text-ink-300 focus:border-teal-700 rtl:pr-9 rtl:pl-4 ltr:pl-9 ltr:pr-4"
            />
          </div>
        </form>

        <div className="ms-auto flex items-center gap-2 sm:gap-3">
          <Link
            href="/prescription"
            className="flex items-center gap-1.5 rounded-full bg-maroon-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-maroon-800 sm:px-4"
          >
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">{t("prescription.navLabel")}</span>
          </Link>
          <LanguageSwitcher />
          <Link
            href="/cart"
            aria-label={t("nav.cart")}
            className="relative rounded-full p-2 text-ink-700 transition hover:bg-teal-50 hover:text-teal-900"
          >
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1 rtl:-left-1 ltr:-right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-maroon-700 px-1 text-[11px] font-bold text-white">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            aria-label="menu"
            className="rounded-full p-2 text-ink-700 hover:bg-teal-50 md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-teal-100 bg-white px-4 py-4 md:hidden">
          <form onSubmit={submitSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="search"
                placeholder={t("nav.search")}
                className="w-full rounded-full border border-teal-100 bg-teal-50/60 py-2 text-sm outline-none rtl:pr-9 rtl:pl-4 ltr:pl-9 ltr:pr-4"
              />
            </div>
          </form>
          <nav className="flex flex-col gap-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm font-semibold text-ink-700"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
