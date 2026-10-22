import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import {
  stripLocalePrefix,
  isLocalizedPublicPath,
  SITE_LOCALE_HEADER,
} from "@/lib/i18n/site-locale";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/locale";

export async function updateSession(
  request: NextRequest,
  response?: NextResponse,
): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const searchParams = request.nextUrl.searchParams;

  // 1. Permanently redirect /ar (and /ar/...) to the same path without /ar
  if (pathname === "/ar" || pathname.startsWith("/ar/")) {
    const redirectPath =
      pathname === "/ar" || pathname === "/ar/" ? "/" : pathname.slice(3);
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = redirectPath;
    return NextResponse.redirect(redirectUrl, 308);
  }

  // 2. Compute de-prefixed path and locale
  const { path } = stripLocalePrefix(pathname);
  const isEnRoute = pathname === "/en" || pathname.startsWith("/en/");
  const isLocalized = isLocalizedPublicPath(path);

  // 3. Handle /en routing
  if (isEnRoute && !isLocalized) {
    // Non-localized path with /en prefix (e.g. /en/login, /en/dashboard) -> redirect 308
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = path;
    return NextResponse.redirect(redirectUrl, 308);
  }

  const isRewrite = isEnRoute && isLocalized;

  // Request with de-prefixed x-pathname so layout can detect current route and avoid redirect loops
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", path);
  requestHeaders.set("x-url", request.nextUrl.href);

  if (isLocalized) {
    requestHeaders.set(SITE_LOCALE_HEADER, isEnRoute ? "en" : "ar");
  }

  // Next.js expects { request: { headers } } — not a full NextRequest
  const requestWithHeaders = { headers: requestHeaders };

  // Check if already on settings page with error - don't process further to avoid loops
  const isSettingsPage = path.includes("/dashboard/settings");
  const hasErrorParam =
    searchParams.get("error") === "token_expired" ||
    searchParams.get("error") === "google_disconnected";

  // If already on settings with error, just pass through
  if (isSettingsPage && hasErrorParam) {
    return NextResponse.next({ request: requestWithHeaders });
  }

  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = path;

  const createBaseResponse = (): NextResponse => {
    if (response) return response;
    if (isRewrite) {
      return NextResponse.rewrite(rewriteUrl, {
        request: requestWithHeaders,
      });
    }
    return NextResponse.next({
      request: requestWithHeaders,
    });
  };

  let supabaseResponse = createBaseResponse();

  // The language a visitor last browsed the public site in becomes their
  // preference, so /login, /signup and the dashboard open in that language
  // (those pages share the root layout and read the cookie, not the URL).
  const siteLocale = isEnRoute ? "en" : "ar";
  if (
    isLocalized &&
    request.cookies.get(LOCALE_COOKIE_NAME)?.value !== siteLocale
  ) {
    supabaseResponse.cookies.set(LOCALE_COOKIE_NAME, siteLocale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // nosemgrep: javascript.koa.web.cookies-default-koa
          // Cookie options (including SameSite) are set by Supabase SDK below
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          const currentCookies = supabaseResponse.cookies.getAll();
          supabaseResponse = createBaseResponse();
          currentCookies.forEach((cookie) =>
            supabaseResponse.cookies.set(cookie.name, cookie.value, cookie),
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // API routes that should bypass auth (webhooks, inngest, public APIs, etc.)
  const bypassAuthRoutes = [
    "/api/inngest",
    "/api/internal",
    "/api/health",
    "/api/status",
    "/api/webhooks",
    "/api/chat/public",
    // Powers the business lookup on the public free tools — no session exists there
    "/api/places",
  ];

  const shouldBypassAuth = bypassAuthRoutes.some(
    (route) => path === route || path.startsWith(route + "/"),
  );

  // Let API routes through without auth check
  if (shouldBypassAuth) {
    return supabaseResponse;
  }

  // Check if this is an API route (should return 401, not redirect)
  const isApiRoute = path.startsWith("/api/");

  // Public routes - accessible without authentication.
  // Everything the marketing site and the free tools serve lives here; the
  // login wall starts at /dashboard. Prefix matching below also covers the
  // dynamic children (/blog/[slug], /compare/[slug], /alternatives/[tool]).
  const publicRoutes = [
    "/",
    "/login",
    "/signup",
    "/privacy",
    "/terms",
    "/about",
    "/contact",
    "/pricing",
    "/status",
    "/changelog",
    "/features",
    "/compare",
    "/blog",
    "/tools",
    "/alternatives",
    "/auth/callback",
    "/auth/supabase",
    "/forgot-password",
    "/reset-password",
    "/preview",
    // Crawler-facing files — must never redirect to /login
    "/sitemap.xml",
    "/robots.txt",
  ];

  // Check if path matches a public route
  const isPublicRoute = publicRoutes.some(
    (route) => path === route || path.startsWith(route + "/"),
  );

  // Auth routes (login, signup, etc.)
  const isAuthRoute =
    path === "/login" ||
    path === "/signup" ||
    path.startsWith("/auth");

  // Get user session
  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"];

  // getUser() always goes to the network, and the database lives in another
  // region, so this call is the single most expensive thing on the request.
  // Below, `user` decides exactly two things: whether to bounce an anonymous
  // visitor off a private route, and whether to bounce a signed-in one off the
  // login page. A public page that is not an auth route needs neither, so the
  // marketing site, the free tools and robots.txt were each paying a
  // cross-region round trip for an answer nothing read.
  if (isPublicRoute && !isAuthRoute) {
    return supabaseResponse;
  }

  try {
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      if (
        error.message?.includes("session") ||
        error.message?.includes("expired") ||
        error.message?.includes("Invalid") ||
        error.message?.includes("refresh_token_not_found") ||
        error.name === "AuthSessionMissingError"
      ) {
        if (!isPublicRoute && !isAuthRoute) {
          // For API routes, return 401 instead of redirecting
          if (isApiRoute) {
            return NextResponse.json(
              {
                error: "Unauthorized",
                message: "Session expired. Please login again.",
              },
              { status: 401 },
            );
          }

          const url = request.nextUrl.clone();
          url.pathname = "/login";

          const redirectResponse = NextResponse.redirect(url);
          redirectResponse.cookies.delete("sb-access-token");
          redirectResponse.cookies.delete("sb-refresh-token");

          return redirectResponse;
        }
      }
    }

    user = authUser;
  } catch {
    user = null;
  }

  // Protect private routes
  if (!user && !isAuthRoute && !isPublicRoute) {
    // For API routes, return 401 instead of redirecting
    if (isApiRoute) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Authentication required." },
        { status: 401 },
      );
    }

    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Redirect logged-in users away from login page
  // لكن نستثني /auth/callback لأنه يحتاج يشتغل حتى لو المستخدم مسجل
  const isGoogleCallback = path.startsWith("/auth/callback");
  if (user && isAuthRoute && !isGoogleCallback) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
