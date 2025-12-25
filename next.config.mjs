import createNextIntlPlugin from 'next-intl/plugin';
import withBundleAnalyzer from '@next/bundle-analyzer';

// 1. إعداد إضافة تعدد اللغات (Internationalization)
const withNextIntl = createNextIntlPlugin();

// 2. إعداد محلل الحجم (Bundle Analyzer) ليعمل فقط عند الحاجة
const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // تفعيل الـ React Strict Mode لضمان أفضل ممارسات الكود
  reactStrictMode: true,

  // إعدادات الصور (مهمة جداً لمشروعك)
  images: {
    remotePatterns: [
      // 1. صور بروفايلات جوجل (User Avatars)
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      // 2. صور الأماكن من خرائط جوجل (Place Photos)
      {
        protocol: 'https',
        hostname: 'maps.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'maps.gstatic.com',
      },
      // 3. صور Google Business Profile (Logo & Cover)
      {
        protocol: 'https',
        hostname: 'streetviewpixels-pa.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'lh5.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'lh4.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'lh6.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '*.ggpht.com',
      },
      {
        protocol: 'https',
        hostname: 'business.google.com',
      },
      // 4. تخزين Supabase (لصور المستخدمين المرفوعة يدوياً)
      {
        protocol: 'https',
        hostname: '**.supabase.co', // يسمح بكل الدومينات الفرعية لـ Supabase
      },
    ],
    // تقليل حجم الصور لتحسين الأداء (اختياري لكن مفيد)
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // إعدادات تجريبية لتحسين الأداء (اختياري)
  experimental: {
    // optimizePackageImports: ['lucide-react'], // تفعيل هذا السطر إذا لاحظت بطء في التحميل
    serverActions: {
      bodySizeLimit: '2mb', // زيادة حد حجم البيانات المرسلة للسيرفر (مفيد لرفع الصور)
    },
  },

  // تجاهل أخطاء الـ Linting والـ Types أثناء البناء (لضمان عدم توقف الـ Deploy بسبب أخطاء بسيطة)
  // eslint: { ignoreDuringBuilds: true },
  // typescript: { ignoreBuildErrors: true },
};

// 3. تصدير الإعدادات مع دمج الإضافات (Plugins)
export default bundleAnalyzer(withNextIntl(nextConfig));