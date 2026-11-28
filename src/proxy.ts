import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

// Protects /admin routes with a verified Supabase session and a database
// allowlist check. Anonymous uploads and ordinary Auth accounts are not admins.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // getClaims() validates the JWT signature against Supabase's published
  // keys. Its data can be null before the first authenticated request.
  const { data, error: claimsError } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const path = request.nextUrl.pathname;
  const isAdminRoute = path.startsWith("/admin") && path !== "/admin/login";
  let isRealAdminSession = false;

  if (!claimsError && claims?.sub && claims.is_anonymous !== true) {
    // The database allowlist is the source of truth. A normal Supabase Auth
    // user must not gain admin access just by creating an account.
    const { data: isAdmin, error: adminCheckError } = await supabase.rpc("is_admin");
    isRealAdminSession = !adminCheckError && isAdmin === true;
  }

  const redirectWithRefreshedCookies = (destination: URL) => {
    const redirectResponse = NextResponse.redirect(destination);
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  };

  if (isAdminRoute && !isRealAdminSession) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("redirectedFrom", path);
    return redirectWithRefreshedCookies(loginUrl);
  }

  if (path === "/admin/login" && isRealAdminSession) {
    return redirectWithRefreshedCookies(new URL("/admin/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
