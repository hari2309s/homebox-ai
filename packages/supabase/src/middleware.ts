import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { supabasePublishableKey, supabaseUrl } from "./env";

const PUBLIC_PATHS = ["/login", "/signup", "/auth", "/forgot-password", "/welcome"];

/**
 * Refreshes the Supabase session cookie on every request and redirects
 * unauthenticated requests away from protected routes. Call this from
 * apps/web/middleware.ts.
 */
export async function updateSession(request: NextRequest) {
  // Lets server layouts know the current path (e.g. so first-run onboarding never hijacks an invite link).
  request.headers.set("x-pathname", request.nextUrl.pathname);
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublicPath = PUBLIC_PATHS.some((path) => request.nextUrl.pathname.startsWith(path));

  // Signed-out visitors to the bare domain see the landing page, not a login form.
  if (!user && request.nextUrl.pathname === "/") {
    const welcomeUrl = request.nextUrl.clone();
    welcomeUrl.pathname = "/welcome";
    welcomeUrl.search = "";
    return NextResponse.redirect(welcomeUrl);
  }

  if (!user && !isPublicPath) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    // Preserved so e.g. an invite link (/join/[token]) survives a
    // sign-in/sign-up detour instead of dropping the visitor on /items.
    const originalPath = request.nextUrl.search
      ? `${request.nextUrl.pathname}${request.nextUrl.search}`
      : request.nextUrl.pathname;
    loginUrl.searchParams.set("redirectTo", originalPath);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}
