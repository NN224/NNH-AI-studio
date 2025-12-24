import { isSessionExpiredError } from "@/lib/auth/handle-auth-error";
import { logger } from "@/lib/utils/logger";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { locales } from "./i18n";
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  shouldProtectRequest,
} from "./lib/security/csrf";
import {
  checkEdgeRateLimit,
  createRateLimitResponse,
  getClientIP,
  getDynamicRateLimit,
  isSuspiciousRequest,
} from "./lib/security/edge-rate-limit";
import {
  HSTS_HEADER,
  SECURITY_HEADERS,
  generateCSP,
} from "./lib/security/headers";

// ============================================================================
// CSRF Validation Helper
// ============================================================================

/**
 * Validates CSRF token from request headers against cookie.
 * Uses constant-time comparison to prevent timing attacks.
 */
function validateCSRFMiddleware(request: NextRequest): boolean {
  const csrfHeader = request.headers.get(CSRF_HEADER_NAME);
  const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;

  // Both must be present
  if (!csrfHeader || !csrfCookie) {
    return false;
  }

  // Constant-time comparison to prevent timing attacks
  if (csrfHeader.length !== csrfCookie.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < csrfHeader.length; i++) {
    result |= csrfHeader.charCodeAt(i) ^ csrfCookie.charCodeAt(i);
  }

  return result === 0;
}

// ============================================================================
// Security Headers
// ============================================================================

function applySecurityHeaders(response: NextResponse): NextResponse {
  // Apply basic security headers
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    if (value) {
      response.headers.set(key, value);
    }
  });

  // Apply HSTS in production only
  if (process.env.NODE_ENV === "production") {
    Object.entries(HSTS_HEADER).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
  }

  // Apply CSP only in production (generateCSP returns null in dev/test)
  const csp = generateCSP();
  if (csp) {
    response.headers.set("Content-Security-Policy", csp);
  }

  return response;
}

// ============================================================================
// Rate Limit Error Page Helper
// ============================================================================

/**
 * Create a user-friendly rate limit error page for page routes
 */
function createRateLimitErrorPage(result: { reset: number }): NextResponse {
  const retryAfter = Math.max(0, result.reset - Math.floor(Date.now() / 1000));
  const retryMinutes = Math.ceil(retryAfter / 60);

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Too Many Requests</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      max-width: 500px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 20px;
      padding: 48px 40px;
      text-align: center;
      backdrop-filter: blur(20px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }
    .icon {
      font-size: 72px;
      margin-bottom: 24px;
      animation: pulse 2s ease-in-out infinite;
      filter: drop-shadow(0 4px 8px rgba(255, 107, 53, 0.3));
    }
    @keyframes pulse {
      0%, 100% {
        opacity: 1;
        transform: scale(1);
      }
      50% {
        opacity: 0.7;
        transform: scale(0.95);
      }
    }
    h1 {
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 16px;
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      line-height: 1.4;
    }
    p {
      font-size: 16px;
      line-height: 1.8;
      color: rgba(255, 255, 255, 0.85);
      margin-bottom: 12px;
    }
    .retry-info {
      background: rgba(255, 107, 53, 0.12);
      border: 1px solid rgba(255, 107, 53, 0.35);
      border-radius: 12px;
      padding: 20px;
      margin: 28px 0;
    }
    .retry-label {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.7);
      margin-bottom: 8px;
    }
    .retry-time {
      font-size: 32px;
      font-weight: 700;
      color: #ff6b35;
      margin: 8px 0;
      text-shadow: 0 2px 8px rgba(255, 107, 53, 0.3);
    }
    .button {
      display: inline-block;
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 12px;
      text-decoration: none;
      font-weight: 600;
      font-size: 16px;
      margin-top: 24px;
      transition: all 0.3s ease;
      cursor: pointer;
      border: none;
      box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
    }
    .button:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(255, 107, 53, 0.4);
    }
    .button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      transform: none;
    }
    .countdown {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      margin-top: 20px;
      padding: 12px;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 8px;
    }
    #countdown-timer {
      font-weight: 700;
      color: #ff6b35;
      font-size: 16px;
    }
    .security-note {
      margin-top: 24px;
      padding: 16px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      font-size: 13px;
      color: rgba(255, 255, 255, 0.6);
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⏱️</div>
    <h1>Too Many Requests</h1>
    <p>You've exceeded the maximum number of allowed requests.</p>
    <p>This is a security measure to protect the system from excessive use.</p>

    <div class="retry-info">
      <div class="retry-label">You can try again in:</div>
      <div class="retry-time">${retryMinutes} ${retryMinutes === 1 ? "minute" : "minutes"}</div>
    </div>

    <button id="retry-button" class="button" disabled>
      Please wait...
    </button>

    <div class="countdown">
      Time remaining: <span id="countdown-timer">${retryAfter}</span> seconds
    </div>

    <div class="security-note">
      🔒 This security measure protects your account and our system from suspicious activity.
      <br>
      If you believe this is an error, please contact technical support.
    </div>
  </div>

  <script>
    let remainingSeconds = ${retryAfter};
    const button = document.getElementById('retry-button');
    const timer = document.getElementById('countdown-timer');

    function updateCountdown() {
      if (remainingSeconds <= 0) {
        button.disabled = false;
        button.textContent = 'Try Again Now';
        button.onclick = () => window.location.reload();
        timer.textContent = '0';
        return;
      }

      timer.textContent = remainingSeconds.toString();
      remainingSeconds--;
      setTimeout(updateCountdown, 1000);
    }

    updateCountdown();
  </script>
</body>
</html>
  `;

  return new NextResponse(html, {
    status: 429,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": retryAfter.toString(),
      "X-RateLimit-Reset": result.reset.toString(),
    },
  });
}

// ============================================================================
// Main Middleware
// ============================================================================

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const hostname = request.headers.get("host") || "";

  // -------------------------------------------------------------------------
  // MAINTENANCE MODE - Check environment variable
  // -------------------------------------------------------------------------
  const isMaintenanceMode = process.env.MAINTENANCE_MODE === "true";
  const maintenanceBypassKey = request.cookies.get("maintenance_bypass")?.value;
  const bypassSecret =
    process.env.MAINTENANCE_BYPASS_SECRET || "nnh-admin-2024";

  // Allow bypass with secret cookie or query param
  const bypassFromQuery = request.nextUrl.searchParams.get("bypass");
  if (bypassFromQuery === bypassSecret) {
    const response = NextResponse.redirect(new URL(pathname, request.url));
    response.cookies.set("maintenance_bypass", "true", {
      maxAge: 60 * 60 * 24,
    }); // 24 hours
    return response;
  }

  if (isMaintenanceMode && maintenanceBypassKey !== "true") {
    // Allow access to maintenance page, API routes for health checks, and static files
    const allowedPaths = [
      "/maintenance.html",
      "/api/health",
      "/_next/",
      "/favicon",
    ];
    const isAllowed = allowedPaths.some((path) => pathname.startsWith(path));

    if (!isAllowed) {
      return NextResponse.rewrite(new URL("/maintenance.html", request.url));
    }
  }

  // -------------------------------------------------------------------------
  // DEV CANONICAL HOST
  // -------------------------------------------------------------------------
  // In local development, requests can arrive with host 0.0.0.0. If the browser
  // ends up on 0.0.0.0, cookies are scoped to that host and auth flows can get
  // stuck there. Canonicalize to localhost early.
  if (process.env.NODE_ENV !== "production" && hostname.startsWith("0.0.0.0")) {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.hostname = "localhost";
    return NextResponse.redirect(canonicalUrl);
  }

  // -------------------------------------------------------------------------
  // ADMIN SUBDOMAIN HANDLING - STRICT SECURITY
  // -------------------------------------------------------------------------
  // Handle admin.nnh.ae with strict authentication
  if (hostname.startsWith("admin.")) {
    // Force HTTPS in production
    if (
      process.env.NODE_ENV === "production" &&
      request.headers.get("x-forwarded-proto") !== "https"
    ) {
      // Validate HTTPS redirect URL
      const secureUrl = new URL(`https://${hostname}${pathname}`);
      if (secureUrl.hostname === hostname) {
        return NextResponse.redirect(secureUrl);
      }
      // Fallback to homepage if validation fails
      return NextResponse.redirect("https://" + hostname);
    }

    // Check if on auth page (with or without locale prefix)
    const isOnAuthPage =
      pathname.includes("/admin/auth") || pathname.endsWith("/auth");
    const isApiRoute = pathname.startsWith("/api/");

    // Redirect to admin auth if not on auth page
    if (!isOnAuthPage && !isApiRoute) {
      // Check for valid admin session
      const adminSession = request.cookies.get("admin_2fa_verified")?.value;
      const sessionTime = request.cookies.get("admin_2fa_time")?.value;

      if (!adminSession || adminSession !== "true" || !sessionTime) {
        return NextResponse.redirect(new URL("/en/admin/auth", request.url));
      }

      // Check session expiry (30 minutes)
      const timeDiff = Date.now() - parseInt(sessionTime);
      if (timeDiff > 30 * 60 * 1000) {
        // Clear expired session
        const response = NextResponse.redirect(
          new URL("/en/admin/auth", request.url),
        );
        response.cookies.delete("admin_2fa_verified");
        response.cookies.delete("admin_2fa_time");
        return response;
      }
    }

    // For admin subdomain, let the request continue to the admin pages
    // The intl middleware will handle locale routing
  }

  // -------------------------------------------------------------------------
  // 1. SECURITY: Block suspicious requests immediately
  // -------------------------------------------------------------------------
  // RE-ENABLED with improved detection and fewer false positives
  if (isSuspiciousRequest(request)) {
    logger.warn("[Middleware] Blocked suspicious request", {
      ip: getClientIP(request),
      path: pathname,
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
      timestamp: new Date().toISOString(),
    });

    // Return 403 Forbidden with minimal information
    return new NextResponse("Forbidden", {
      status: 403,
      headers: {
        "Content-Type": "text/plain",
      },
    });
  }

  // -------------------------------------------------------------------------
  // 2. RATE LIMITING - RE-ENABLED with proper fallback
  // -------------------------------------------------------------------------
  // Apply rate limiting based on request characteristics
  // Uses Redis if available, otherwise FAILS OPEN (allows requests)
  try {
    const rateLimitConfig = getDynamicRateLimit(request);
    const identifier = rateLimitConfig.identifier(request);

    // Check rate limit
    const rateLimitResult = await checkEdgeRateLimit(
      identifier,
      rateLimitConfig.limit,
      rateLimitConfig.windowSeconds,
    );

    // If rate limit exceeded, return appropriate response
    if (!rateLimitResult.success) {
      logger.warn("[Middleware] Rate limit exceeded", {
        ip: getClientIP(request),
        path: pathname,
        limit: rateLimitResult.limit,
        remaining: rateLimitResult.remaining,
        reset: rateLimitResult.reset,
      });

      // ✅ FIX: Check if this is an API route or page route
      const isApiRoute = pathname.startsWith("/api/");

      if (isApiRoute) {
        // For API routes: return JSON 429 response
        return createRateLimitResponse(rateLimitResult);
      } else {
        // For page routes: return user-friendly HTML error page
        return createRateLimitErrorPage(rateLimitResult);
      }
    }

    // Add rate limit headers to successful requests (for monitoring)
    // These will be added to the response later
    request.headers.set("X-RateLimit-Limit", rateLimitResult.limit.toString());
    request.headers.set(
      "X-RateLimit-Remaining",
      rateLimitResult.remaining.toString(),
    );
    request.headers.set("X-RateLimit-Reset", rateLimitResult.reset.toString());
  } catch (error) {
    // If rate limiting fails completely, log and continue (FAIL OPEN)
    logger.error("[Middleware] Rate limiting error - allowing request", {
      error: error instanceof Error ? error.message : String(error),
      path: pathname,
      ip: getClientIP(request),
    });
    // Continue processing request
  }

  const _isAdminSubdomain = hostname.startsWith("admin.");
  const _isAdminPath = pathname.startsWith("/admin");

  // -------------------------------------------------------------------------
  // 3. CSRF PROTECTION for state-changing requests
  // -------------------------------------------------------------------------
  // Validate CSRF token for POST, PUT, DELETE, PATCH requests
  // Skip for OAuth callbacks, webhooks (they have their own auth)
  if (shouldProtectRequest(request)) {
    const isValidCSRF = validateCSRFMiddleware(request);

    if (!isValidCSRF) {
      logger.warn("[SECURITY] CSRF validation failed", {
        ip: getClientIP(request),
        path: pathname,
        method: request.method,
        timestamp: new Date().toISOString(),
      });

      return new NextResponse(
        JSON.stringify({ error: "Invalid or missing CSRF token" }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  }

  // -------------------------------------------------------------------------
  // 4. Initialize response with security headers
  // -------------------------------------------------------------------------
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Apply security headers to all responses
  response = applySecurityHeaders(response);

  // Add rate limit headers to response (if available)
  const rateLimitLimit = request.headers.get("X-RateLimit-Limit");
  const rateLimitRemaining = request.headers.get("X-RateLimit-Remaining");
  const rateLimitReset = request.headers.get("X-RateLimit-Reset");

  if (rateLimitLimit && rateLimitRemaining && rateLimitReset) {
    response.headers.set("X-RateLimit-Limit", rateLimitLimit);
    response.headers.set("X-RateLimit-Remaining", rateLimitRemaining);
    response.headers.set("X-RateLimit-Reset", rateLimitReset);
  }

  // -------------------------------------------------------------------------
  // 5. Handle i18n routing (skip for API routes)
  // -------------------------------------------------------------------------
  let i18nResponse: NextResponse | undefined;

  // Skip i18n for API routes, sentry pages, and other non-page routes
  const skipI18nPaths = [
    "/api/",
    "/api/inngest", // Explicitly skip Inngest API route
    "/sentry-example-page",
    "/monitoring",
    "/_next/",
    "/favicon",
    "/manifest",
    "/sitemap",
    "/robots",
  ];

  const shouldSkipI18n = skipI18nPaths.some((path) =>
    pathname.startsWith(path),
  );

  if (!shouldSkipI18n) {
    const handleI18nRouting = createIntlMiddleware({
      locales,
      defaultLocale: "en",
    });

    i18nResponse = handleI18nRouting(request);

    // Apply security headers to i18n response as well
    if (i18nResponse) {
      applySecurityHeaders(i18nResponse);

      // Add rate limit headers to i18n response too
      if (rateLimitLimit && rateLimitRemaining && rateLimitReset) {
        i18nResponse.headers.set("X-RateLimit-Limit", rateLimitLimit);
        i18nResponse.headers.set("X-RateLimit-Remaining", rateLimitRemaining);
        i18nResponse.headers.set("X-RateLimit-Reset", rateLimitReset);
      }
    }
  }

  // Create Supabase client for auth checks
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    },
  );

  // -------------------------------------------------------------------------
  // 6. Check auth for protected routes
  // -------------------------------------------------------------------------
  const pathSegments = pathname.split("/");
  const potentialLocale = pathSegments[1];
  const locale = (locales as readonly string[]).includes(potentialLocale)
    ? potentialLocale
    : "en";

  // Check if this is the root page (/ or /[locale]) or /dashboard
  const isRootPage =
    pathname === "/" ||
    pathname === "/dashboard" ||
    pathname.endsWith("/dashboard") ||
    (pathSegments.length === 2 &&
      (locales as readonly string[]).includes(potentialLocale));

  // Redirect authenticated users from root to /home
  if (isRootPage) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      // Validate home redirect URL
      const homeUrl = new URL(`/${locale}/home`, request.url);
      if (homeUrl.origin === request.nextUrl.origin) {
        return NextResponse.redirect(homeUrl);
      }
      // Fallback to safe redirect
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Routes that require authentication
  const protectedPaths = [
    "/home",
    "/approvals",
    "/locations",
    "/products",
    "/reviews",
    "/questions",
    "/posts",
    "/media",
    "/analytics",
    "/automation",
    "/settings",
    "/metrics",
    "/youtube-dashboard",
    "/sync-progress",
    "/sync-diagnostics",
    "/owner-diagnostics",
    "/admin", // Add admin routes to protected paths
  ];

  // -------------------------------------------------------------------------
  // Protected API routes (return JSON 401, never redirect to HTML)
  // -------------------------------------------------------------------------
  const protectedApiPrefixes = [
    "/api/gmb/",
    "/api/reviews",
    "/api/questions",
    "/api/posts",
    "/api/media",
    "/api/locations",
    "/api/analytics",
    "/api/settings",
    "/api/dashboard",
    "/api/notifications",
    "/api/youtube",
    "/api/tasks",
    "/api/upload",
    "/api/sync",
    "/api/user",
    "/api/competitors",
  ];

  const isProtectedApiRoute =
    pathname.startsWith("/api/") &&
    protectedApiPrefixes.some((prefix) => pathname.startsWith(prefix));

  // Routes that REQUIRE GMB connection (subset of protected routes)
  // Users without GMB connection will be redirected to /home
  const gmbRequiredPaths = [
    "/locations",
    "/products",
    "/reviews",
    "/questions",
    "/posts",
    "/media",
    "/analytics",
    "/automation",
  ];

  // Routes that are allowed WITHOUT GMB connection (for documentation)
  // These are implicitly exempt since they're not in gmbRequiredPaths
  const _gmbExemptPaths = [
    "/home",
    "/settings",
    "/youtube-dashboard",
    "/sync-progress",
    "/sync-diagnostics",
    "/owner-diagnostics",
    "/metrics",
  ];

  const isProtectedRoute = protectedPaths.some((path) =>
    pathname.includes(path),
  );

  const isGmbRequiredRoute = gmbRequiredPaths.some((path) =>
    pathname.includes(path),
  );

  // Skip auth check for admin routes on admin subdomain (handled separately above)
  const isAdminRoute = pathname.includes("/admin");
  const skipAuthForAdmin =
    isAdminRoute &&
    (hostname.startsWith("admin.") || pathname.includes("/admin/auth"));

  // Skip auth check for E2E tests (Playwright)
  // This allows Playwright to test protected routes without real authentication
  const userAgent = request.headers.get("user-agent") || "";
  const isE2ETest =
    userAgent.toLowerCase().includes("playwright") ||
    userAgent.toLowerCase().includes("headlesschrome") ||
    request.headers.get("x-e2e-test") === "true";

  // In development, also check for test mode via query param or cookie
  const isTestMode =
    process.env.NODE_ENV !== "production" &&
    (request.nextUrl.searchParams.get("e2e") === "true" ||
      request.cookies.get("e2e_test_mode")?.value === "true");

  if (
    (isProtectedRoute || isProtectedApiRoute) &&
    !skipAuthForAdmin &&
    !isE2ETest &&
    !isTestMode
  ) {
    let user = null;
    let authError = null;

    try {
      const result = await supabase.auth.getUser();
      user = result.data?.user;
      authError = result.error;
    } catch (err) {
      // Catch any unexpected errors during auth check
      authError = err;
      logger.error("[Middleware] Unexpected error during auth check", {
        error: err instanceof Error ? err.message : String(err),
        path: pathname,
      });
    }

    if (authError || !user) {
      // Check if this is a session expiry error using our comprehensive checker
      const isExpiredSession = isSessionExpiredError(authError);

      if (isExpiredSession) {
        logger.warn("[Middleware] Session expired, redirecting to login", {
          errorMessage:
            authError instanceof Error ? authError.message : String(authError),
          path: pathname,
          ip: getClientIP(request),
        });
      }

      // For API routes, return JSON error instead of redirect
      if (pathname.startsWith("/api/")) {
        return new NextResponse(
          JSON.stringify({
            error: isExpiredSession ? "Session expired" : "Unauthorized",
            message: isExpiredSession
              ? "Your session has expired. Please log in again."
              : "Authentication required",
            code: isExpiredSession ? "SESSION_EXPIRED" : "AUTH_REQUIRED",
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Build login redirect URL
      const requestUrl = new URL(request.url);
      
      // Check for forwarded headers (from Cloudflare Tunnel, etc.)
      const forwardedHost = request.headers.get("x-forwarded-host");
      const forwardedProto = request.headers.get("x-forwarded-proto");
      const hostHeader = request.headers.get("host");
      
      let baseOrigin: string;
      if (forwardedHost) {
        baseOrigin = `${forwardedProto || "https"}://${forwardedHost}`;
      } else if (hostHeader?.includes("dev.nnh.ae")) {
        baseOrigin = `https://${hostHeader}`;
      } else if (
        process.env.NODE_ENV !== "production" &&
        requestUrl.hostname === "0.0.0.0"
      ) {
        baseOrigin = `http://localhost:${requestUrl.port || "5050"}`;
      } else {
        baseOrigin = requestUrl.origin;
      }
      
      const loginUrl = new URL(`/${locale}/auth/login`, baseOrigin);
      loginUrl.searchParams.set("redirectedFrom", pathname);

      // Add session_expired error param for user-friendly message on login page
      if (isExpiredSession) {
        loginUrl.searchParams.set("error", "session_expired");
      }

      // Validate redirect URL to prevent open redirect attacks
      if (loginUrl.origin === baseOrigin) {
        const redirectResponse = NextResponse.redirect(loginUrl);

        // Clear potentially stale auth cookies on session expiry
        if (isExpiredSession) {
          // Set cookies to expire immediately to clear them
          redirectResponse.cookies.set("sb-access-token", "", {
            maxAge: 0,
            path: "/",
          });
          redirectResponse.cookies.set("sb-refresh-token", "", {
            maxAge: 0,
            path: "/",
          });
        }

        return redirectResponse;
      }
      // Fallback to safe redirect if URL validation fails
      return NextResponse.redirect(
        new URL(`/${locale}/auth/login`, baseOrigin),
      );
    }

    // -------------------------------------------------------------------------
    // 6b. GMB Connection Check for GMB-required routes
    // -------------------------------------------------------------------------
    // Use cookie-based check first for performance (no DB query)
    // Cookie is set by the OAuth callback and dashboard layout
    if (isGmbRequiredRoute) {
      const gmbConnectedCookie = request.cookies.get("gmb_connected")?.value;

      // If cookie says connected, trust it (fast path)
      if (gmbConnectedCookie === "true") {
        // User has GMB connection, allow access
      } else if (gmbConnectedCookie === "false") {
        // Cookie explicitly says not connected, redirect to home
        logger.warn(
          "[Middleware] GMB not connected (cookie), redirecting to home",
        );
        // Validate GMB redirect URL
        const homeUrl = new URL(`/${locale}/home`, request.url);
        if (homeUrl.origin === request.nextUrl.origin) {
          homeUrl.searchParams.set("gmb_required", "true");
          return NextResponse.redirect(homeUrl);
        }
        // Fallback to safe redirect
        return NextResponse.redirect(new URL("/", request.url));
      } else {
        // No cookie - allow access, let layout.tsx handle GMB check
        // The dashboard layout will show GMBOnboardingView if not connected
        // This avoids redirect loops and DB calls in middleware
        logger.info(
          "[Middleware] No GMB cookie, allowing access - layout will handle",
        );
        // Don't redirect - the layout.tsx will:
        // 1. Check GMB status via useGMBStatus()
        // 2. Set the cookie for future requests
        // 3. Show GMBOnboardingView if not connected
      }
    }
  }

  // -------------------------------------------------------------------------
  // 7. Redirect authenticated users away from auth pages
  // -------------------------------------------------------------------------
  const authPaths = ["/auth/login", "/auth/signup"];
  const isAuthRoute = authPaths.some((path) => pathname.includes(path));

  if (isAuthRoute) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      // Safe redirect to home page (same origin)
      const homeUrl = new URL(`/${locale}/home`, request.url);
      return NextResponse.redirect(homeUrl);
    }
  }

  return i18nResponse || response;
}

export const config = {
  matcher: [
    // Match all paths except static files and Inngest API
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sitemap\\.xml|robots\\.txt|api/inngest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
    // Also match API routes for rate limiting (except Inngest)
    "/api/((?!inngest).*)",
  ],
  runtime: "nodejs",
};
