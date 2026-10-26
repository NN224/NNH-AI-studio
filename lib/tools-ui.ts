type ToolsLocale = "en" | "ar";

interface ToolUiItem {
  title: string;
  description: string;
  href: string;
  badge: string;
  available: boolean;
}

const TOOLS_UI_COPY = {
  en: {
    metaTitle: "Free Local SEO Tools | NNH AI Studio",
    metaDescription:
      "Free tools to audit and optimize your Google Business Profile. Improve your local SEO, manage reviews, and rank higher on Google Maps.",
    keywords: [
      "free local SEO tools",
      "Google Business Profile tools",
      "GBP audit tool",
      "local SEO checker",
      "Google Maps optimization",
    ],
    schemaName: "Free Local SEO Tools",
    schemaDescription:
      "Free tools to audit and optimize your Google Business Profile.",
    heroBadge: "100% Free - No Sign-up Required",
    heroTitle: "Free Local SEO Tools",
    heroAccent: "Free",
    heroDescription:
      "Professional-grade tools to audit, optimize, and grow your Google Business Profile - completely free, no account needed.",
    freeBadge: "Free",
    tools: [
      {
        title: "Google Business Profile Audit",
        description:
          "Get a comprehensive audit of your Google Business Profile with actionable recommendations to improve your local SEO rankings.",
        href: "/tools/gbp-audit",
        badge: "Free",
        available: true,
      },
      {
        title: "Review Response Generator",
        description:
          "Generate professional, personalized responses to Google reviews instantly. Choose from 4 tones and get 3 response variations with no AI API needed.",
        href: "/tools/review-generator",
        badge: "Free",
        available: true,
      },
      {
        title: "Local SEO Checklist",
        description:
          "Interactive checklist with 50+ items across 6 categories. Track your progress, get how-to guides, and export as PDF.",
        href: "/tools/seo-checklist",
        badge: "Free",
        available: true,
      },
    ] satisfies ToolUiItem[],
  },
  ar: {
    metaTitle: "أدوات مجانية لتحسين محركات البحث المحلية | NNH AI Studio",
    metaDescription:
      'أدوات مجانية لتدقيق "الملف التجاري على Google" وتحسينه. يمكنك تحسين ترتيب مؤسستك في نتائج البحث المحلية، وإدارة المراجعات، والظهور في مرتبة أعلى على "خرائط Google".',
    keywords: [
      "أدوات مجانية لتحسين محركات البحث المحلية",
      'أدوات "الملف التجاري على Google"',
      'أداة تدقيق "الملف التجاري على Google"',
      "فحص تحسين محركات البحث المحلية",
      'تحسين الترتيب على "خرائط Google"',
    ],
    schemaName: "أدوات مجانية لتحسين محركات البحث المحلية",
    schemaDescription:
      'أدوات مجانية لتدقيق "الملف التجاري على Google" وتحسينه.',
    heroBadge: "مجانية 100% - بدون اشتراك",
    heroTitle: "أدوات مجانية لتحسين محركات البحث المحلية",
    heroAccent: "مجانية",
    heroDescription:
      'أدوات احترافية لتدقيق "الملف التجاري على Google" وتحسينه وتنميته — مجانًا بالكامل، بدون الحاجة إلى حساب.',
    freeBadge: "مجانًا",
    tools: [
      {
        title: 'تدقيق "الملف التجاري على Google"',
        description:
          "احصل على تدقيق شامل لملفك التجاري على Google مع توصيات قابلة للتنفيذ لتحسين ترتيب مؤسستك في نتائج البحث المحلية.",
        href: "/tools/gbp-audit",
        badge: "مجانًا",
        available: true,
      },
      {
        title: "أداة إنشاء الردود على المراجعات",
        description:
          "أنشئ ردودًا احترافية ومخصصة على مراجعات Google فورًا. اختَر من بين 4 نبرات واحصل على 3 خيارات لكل ردّ بدون الحاجة إلى مفتاح API للذكاء الاصطناعي.",
        href: "/tools/review-generator",
        badge: "مجانًا",
        available: true,
      },
      {
        title: "قائمة التحقق لتحسين محركات البحث المحلية",
        description:
          "قائمة تفاعلية تضم أكثر من 50 عنصرًا في 6 فئات. يمكنك متابعة مستوى تقدّمك، والاطلاع على أدلة إرشادية، وتصدير التقرير بتنسيق PDF.",
        href: "/tools/seo-checklist",
        badge: "مجانًا",
        available: true,
      },
    ] satisfies ToolUiItem[],
  },
} as const;

export function getToolsUiCopy(
  locale: ToolsLocale,
): (typeof TOOLS_UI_COPY)[ToolsLocale] {
  return TOOLS_UI_COPY[locale];
}
