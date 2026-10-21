import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function updateSession(
  request: NextRequest,
  response?: NextResponse,
): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const searchParams = request.nextUrl.searchParams;

  // Request with x-pathname so layout can detect current route and avoid redirect loops
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("x-url", request.nextUrl.href);

  // Next.js expects { request: { headers } } — not a full NextRequest
  const requestWithPathname = { headers: requestHeaders };

  // Check if already on settings page with error - don't process further to avoid loops
  const isSettingsPage = pathname.includes("/dashboard/settings");
  const hasErrorParam =
    searchParams.get("error") === "token_expired" ||
    searchParams.get("error") === "google_disconnected";

  // If already on settings with error, just pass through
  if (isSettingsPage && hasErrorParam) {
    return NextResponse.next({ request: requestWithPathname });
  }

  let supabaseResponse =
    response ||
    NextResponse.next({
      request: requestWithPathname,
    });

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
          supabaseResponse = NextResponse.next({
            request: requestWithPathname,
          });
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
    (route) => pathname === route || pathname.startsWith(route + "/"),
  );

  // Let API routes through without auth check
  if (shouldBypassAuth) {
    return supabaseResponse;
  }

  // Check if this is an API route (should return 401, not redirect)
  const isApiRoute = pathname.startsWith("/api/");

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
    (route) => pathname === route || pathname.startsWith(route + "/"),
  );

  // Auth routes (login, signup, etc.)
  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/auth");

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

          const response = NextResponse.redirect(url);
          response.cookies.delete("sb-access-token");
          response.cookies.delete("sb-refresh-token");

          return response;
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
  const isGoogleCallback = pathname.startsWith("/auth/callback");
  if (user && isAuthRoute && !isGoogleCallback) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
