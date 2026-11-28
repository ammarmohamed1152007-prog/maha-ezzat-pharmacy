// Server Component (no "use client") so this route segment config is
// actually honored by Next.js. Every /admin/* page is behind Supabase
// auth (see src/proxy.ts) and reads live, per-user data — it should
// never be statically prerendered at build time in the first place.
// This is a defense-in-depth fix alongside moving createClient() calls
// out of component render bodies: even if a future admin page calls a
// browser-only API during render, force-dynamic stops Next.js from ever
// trying to prerender it at build time.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
