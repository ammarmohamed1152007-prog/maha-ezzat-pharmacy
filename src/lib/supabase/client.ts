import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}

/**
 * Used only by the prescription upload feature. Gives the browser an
 * invisible, passwordless session (Supabase Anonymous Sign-In) so a
 * customer's uploaded prescription can be scoped to "owner = this
 * session" in storage RLS instead of being made fully public. The
 * customer never sees a login step — this happens silently right
 * before the upload. Requires Anonymous Sign-Ins to be enabled in the
 * Supabase dashboard (see supabase/migration_002_*.sql).
 */
export async function ensureAnonymousSession(supabase: SupabaseClient) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session) return session;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.session;
}
