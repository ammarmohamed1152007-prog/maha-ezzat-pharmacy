"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Lock, User } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";

// The Admin Dashboard is only reachable after Supabase confirms a real
// session (see src/proxy.ts) — this form is not a client-side gate.
// A "username" is mapped to the Supabase Auth email under the hood, e.g.
// "Maha Ezzat" -> maha-ezzat@maha-ezzat-pharmacy.local (see README).
function usernameToEmail(username: string) {
  const slug = username.trim().toLowerCase().replace(/\s+/g, "-");
  return `${slug}@maha-ezzat-pharmacy.local`;
}

function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password,
    });
    setLoading(false);
    if (authError) {
      setError(t("admin.loginError"));
      return;
    }
    const requested = params.get("redirectedFrom");\n    const safeRedirect = requested && requested.startsWith("/admin/") && !requested.startsWith("//") ? requested : "/admin/dashboard";\n    router.push(safeRedirect);
    router.refresh();
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-card border border-teal-100 bg-white p-7 shadow-card"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/logo.jpeg" alt="logo" width={64} height={64} className="mb-3 rounded-full" />
          <h1 className="font-display text-lg font-extrabold text-ink-900">{t("admin.loginTitle")}</h1>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.username")}</label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full rounded-lg border border-teal-100 py-2.5 text-sm outline-none focus:border-teal-700 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3"
            />
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-1 block text-sm font-semibold text-ink-700">{t("admin.password")}</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 -translate-y-1/2 rtl:right-3 ltr:left-3 h-4 w-4 text-ink-300" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-teal-100 py-2.5 text-sm outline-none focus:border-teal-700 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3"
            />
          </div>
        </div>

        {error && <p className="mb-4 text-sm font-semibold text-maroon-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-teal-900 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? t("common.loading") : t("admin.signIn")}
        </button>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
