"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Settings } from "@/lib/types";
import { fetchSettings, DEFAULT_SETTINGS } from "@/lib/data";

const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    fetchSettings()
      .then((s) => {
        if (s) setSettings(s);
      })
      .catch(() => {
        // fall back to defaults silently — the storefront must not break
        // just because settings haven't loaded yet
      });
  }, []);

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
