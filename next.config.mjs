import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import createNextIntlPlugin from "next-intl/plugin";

// 1. إعداد إضافة تعدد اللغات (Internationalization)
const withNextIntl = createNextIntlPlugin();

const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // تفعيل الـ React Strict Mode لضمان أفضل ممارسات الكود
  reactStrictMode: true,

  // Enable standalone output for Docker deployment (ممتاز أنك أضفت هذا)
  output: "standalone",

  // يثبّت جذر تتبع الملفات على مجلد المشروع.
  // بدونه كان Next يصعد لأعلى (بسبب pnpm-workspace.yaml) فيخرج server.js
  // داخل مسار متداخل يختلف بين الجهاز المحلي وRailway — وهذا ما جعل مسار
  // مجلد كاش الصور غير موثوق وأدى أصلاً لخطأ Permission Denied.
  outputFileTracingRoot: projectRoot,

  // إعدادات الصور (مهمة جداً لمشروعك)
  images: {
    // تحسين الصور مُفعّل. مجلد الكاش يُنشأ ويُمنح صلاحيات الكتابة في
    // nixpacks.toml أثناء البناء، وoutputFileTracingRoot أعلاه يضمن أن
    // مساره ثابت ومعروف.
    // بدون هذا كانت الصور تُرسل بحجمها الأصلي مباشرة من Supabase لكل زائر،
    // وهو سبب استنفاد حصة الـegress.

    // مدة الاحتفاظ بالنسخة المُحسّنة قبل إعادة جلب الأصل من المصدر.
    // كل إعادة جلب = egress من Supabase، لذلك المدة طويلة عمداً.
    minimumCacheTTL: 60 * 60 * 24 * 31, // 31 يوماً

    // الصيغ الحديثة أخف بكثير من JPEG/PNG لنفس الجودة.
    formats: ["image/avif", "image/webp"],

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
      bodySizeLimit: "8mb", // زيادة حد حجم البيانات المرسلة للسيرفر (مفيد لرفع الصور)
    },
  },
};

// 3. تصدير الإعدادات مع دمج الإضافات (Plugins)
export default withNextIntl(nextConfig);
