export type ToolsLocale = "en" | "ar";

export interface ToolUiItem {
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
    metaTitle: "أدوات سيو محلي مجانية | NNH AI Studio",
    metaDescription:
      "أدوات مجانية لتدقيق وتحسين ملفك التجاري على Google، ورفع ظهورك المحلي، وإدارة المراجعات باحترافية.",
    keywords: [
      "أدوات سيو محلي مجانية",
      "أدوات Google Business Profile",
      "تدقيق الملف التجاري",
      "فحص السيو المحلي",
      "تحسين الظهور على خرائط Google",
    ],
    schemaName: "أدوات سيو محلي مجانية",
    schemaDescription: "أدوات مجانية لتدقيق وتحسين ملفك التجاري على Google.",
    heroBadge: "مجانية 100% - بدون تسجيل",
    heroTitle: "أدوات سيو محلي مجانية",
    heroDescription:
      "أدوات احترافية لتدقيق وتحسين وتنمية ملفك التجاري على Google مجانًا بالكامل وبدون الحاجة إلى حساب.",
    freeBadge: "مجاني",
    tools: [
      {
        title: "تدقيق ملف Google Business Profile",
        description:
          "احصل على تدقيق شامل لملفك التجاري على Google مع توصيات عملية تساعدك على تحسين ترتيبك في السيو المحلي.",
        href: "/tools/gbp-audit",
        badge: "مجاني",
        available: true,
      },
      {
        title: "مولّد الرد على المراجعات",
        description:
          "أنشئ ردودًا احترافية ومخصصة على مراجعات Google فورًا، مع 4 نبرات مختلفة و3 اقتراحات لكل مراجعة.",
        href: "/tools/review-generator",
        badge: "مجاني",
        available: true,
      },
      {
        title: "قائمة التحقق للسيو المحلي",
        description:
          "قائمة تفاعلية تضم أكثر من 50 عنصرًا عبر 6 فئات، مع متابعة التقدم وإرشادات عملية وإمكانية التصدير PDF.",
        href: "/tools/seo-checklist",
        badge: "مجاني",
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
