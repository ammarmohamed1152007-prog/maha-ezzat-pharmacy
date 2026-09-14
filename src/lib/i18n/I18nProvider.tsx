"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import en from "./dictionaries/en.json";
import ar from "./dictionaries/ar.json";
import type { Locale } from "@/lib/types";

const dictionaries = { en, ar } as const;
type Dictionary = typeof en;

const STORAGE_KEY = "mep_locale";

interface I18nContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: (path: string, vars?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
  field: <T extends Record<string, any>>(obj: T, base: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getByPath(dict: any, path: string): unknown {
  return path.split(".").reduce((acc, key) => (acc as any)?.[key], dict);
}

function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
  if (stored === "ar" || stored === "en") return stored;
  const nav = window.navigator.language || "ar";
  return nav.toLowerCase().startsWith("ar") ? "ar" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  // Default to "ar" for the very first server render to avoid a flash;
  // the real detection kicks in immediately on mount.
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLocaleState(detectInitialLocale());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    window.localStorage.setItem(STORAGE_KEY, locale);
  }, [locale, hydrated]);

  const setLocale = (l: Locale) => setLocaleState(l);

  const value = useMemo<I18nContextValue>(() => {
    const dict: Dictionary = dictionaries[locale];
    const t = (path: string, vars?: Record<string, string | number>) => {
      let str = getByPath(dict, path);
      if (typeof str !== "string") return path;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          str = (str as string).replace(`{${k}}`, String(v));
        });
      }
      return str as string;
    };
    const field = <T extends Record<string, any>>(obj: T, base: string) =>
      (obj[`${base}_${locale}`] ?? obj[`${base}_en`] ?? "") as string;

    return {
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      t,
      setLocale,
      field,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
