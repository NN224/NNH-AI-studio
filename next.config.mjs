import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs";

// 1. إعداد إضافة تعدد اللغات (Internationalization)
const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // تفعيل الـ React Strict Mode لضمان أفضل ممارسات الكود
  reactStrictMode: true,

  // Enable standalone output for Docker deployment (ممتاز أنك أضفت هذا)
  output: "standalone",

  // إعدادات الصور (مهمة جداً لمشروعك)
  images: {
    // 🚨🚨 الحل الجذري والوحيد لمشكلة Railway Permission Denied 🚨🚨
    // هذا السطر يمنع Next.js من محاولة الكتابة في مجلد الكاش المحمي ويمنع الانهيار
    unoptimized: true,

    remotePatterns: [
      // 1. صور بروفايلات جوجل (User Avatars)
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      // 2. صور الأماكن من خرائط جوجل (Place Photos)
      {
        protocol: "https",
        hostname: "maps.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "maps.gstatic.com",
      },
      // 3. صور Google Business Profile (Logo & Cover)
      {
        protocol: "https",
        hostname: "streetviewpixels-pa.googleapis.com",
      },
      // 4. صور بروفايلات المراجعين من Google (Reviewer Photos)
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh4.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh5.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh6.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh7.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh8.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.ggpht.com",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "business.google.com",
      },
      // 5. Google Storage & CDN (لصور Google Posts)
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "*.storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "googlevideo.com",
      },
      {
        protocol: "https",
        hostname: "*.googlevideo.com",
      },
      // 6. تخزين Supabase (لصور المستخدمين المرفوعة يدوياً)
      {
        protocol: "https",
        hostname: "**.supabase.co", // يسمح بكل الدومينات الفرعية لـ Supabase
      },
    ],
    // تقليل حجم الصور لتحسين الأداء (اختياري لكن مفيد)
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // إعدادات تجريبية لتحسين الأداء (اختياري)
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb", // زيادة حد حجم البيانات المرسلة للسيرفر (مفيد لرفع الصور)
    },
  },
};

// 3. تصدير الإعدادات مع دمج الإضافات (Plugins)
const configWithIntl = withNextIntl(nextConfig);

// 4. Wrap with Sentry
export default withSentryConfig(configWithIntl, {
  org: "nnh-ai-studio",
  project: "nnh-ai-studio",
  // Upload source maps for readable stack traces
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Route Sentry requests through your server (avoids ad-blockers)
  tunnelRoute: "/monitoring",
  silent: !process.env.CI,
});
