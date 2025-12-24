import { withSentryConfig } from "@sentry/nextjs";
import { getContentSecurityPolicy } from "./lib/security/csp.js";

// [stringer:auto-locales:start]
import fs from "fs";
import path from "path";
const __dirname = path.dirname(new URL(import.meta.url).pathname);

const LOCALES_DIR = "i18n/locales";
const resolvedLocalesDir = path.resolve(process.cwd(), LOCALES_DIR);
const localeFiles = fs.existsSync(resolvedLocalesDir)
  ? fs
    .readdirSync(resolvedLocalesDir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("."))
  : [];
const autoLocales = localeFiles.map((f) => path.basename(f, ".json"));
const autoDefaultLocale =
  autoLocales.find((l) => l === "en") || autoLocales[0] || "en";
// [stringer:auto-locales:end]

import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n.ts");

// Only load the bundle analyzer when explicitly requested so production installs
// that omit devDependencies do not error on missing packages.
let withBundleAnalyzer = (config) => config;
if (process.env.ANALYZE === "true") {
  const { default: bundleAnalyzer } = await import("@next/bundle-analyzer");
  withBundleAnalyzer = bundleAnalyzer({ enabled: true });
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow dev tunnel access
  allowedDevOrigins: ['https://dev.nnh.ae', 'dev.nnh.ae'],
  images: {
    unoptimized: true,
  },
  // Disable font optimization in CI environments without internet access
  optimizeFonts: process.env.CI !== "true",
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  // Performance optimizations
  swcMinify: true,
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  compress: true,

  // Optimize bundle size
  experimental: {
    optimizeCss: false,
    scrollRestoration: true,
  },

  // Webpack optimizations
  webpack: (config, { dev, isServer }) => {
    // Ensure path alias "@" always resolves to project root (helps CI/Vercel builds)
    config.resolve = config.resolve || {};
    config.resolve.alias = config.resolve.alias || {};
    config.resolve.alias["@"] = path.resolve(__dirname);

    // Production optimizations
    // Production optimizations disabled temporarily to fix build error
    // if (!dev && !isServer) {
    //   // Add production optimizations here if needed
    // }

    return config;
  },
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/:path*",
        headers: [
          // Allow WebSocket connections for Supabase Realtime
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.anthropic.com https://*.googleapis.com; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';",
          },
          // Prevent iframes to protect against clickjacking
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          // Prevent MIME type sniffing
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          // Enable XSS protection (legacy browsers)
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          // Referrer policy for privacy
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Permissions policy (formerly Feature Policy)
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(*), payment=()",
          },
          // HSTS (Strict Transport Security) - enforce HTTPS
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          // Content Security Policy - comprehensive protection
          {
            key: "Content-Security-Policy",
            value: getContentSecurityPolicy(),
          },
        ].filter((header) => {
          // Remove HSTS header in development to allow HTTP
          if (
            process.env.NODE_ENV !== "production" &&
            !process.env.NEXT_PUBLIC_APP_URL?.includes("dev.nnh.ae")
          ) {
            if (header.key === "Strict-Transport-Security") {
              return false;
            }
          }
          return true;
        }),
      },
      {
        // Additional headers for API routes
        source: "/api/:path*",
        headers: [
          // CORS headers for API - uses environment variable for flexibility
          {
            key: "Access-Control-Allow-Origin",
            value:
              process.env.NODE_ENV === "production"
                ? process.env.NEXT_PUBLIC_APP_URL ||
                process.env.APP_URL ||
                "https://nnh.ae"
                : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5050",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, DELETE, PATCH, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
          {
            key: "Access-Control-Allow-Credentials",
            value: "true",
          },
          // Cache control for API responses
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate, proxy-revalidate",
          },
        ],
      },
      // Note: Next.js handles static file caching automatically
      // For custom caching, use _headers file or middleware
    ];
  },
};

// Disable Sentry in development to avoid Edge runtime eval() errors
const isDev = process.env.NODE_ENV !== "production";

// Skip Sentry wrapper entirely in development to avoid Edge runtime eval() errors
const configuredNextConfig = withNextIntl(withBundleAnalyzer(nextConfig));
export default configuredNextConfig;
