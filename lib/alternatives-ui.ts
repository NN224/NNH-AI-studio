export type AlternativesLocale = "en" | "ar";

const ALTERNATIVES_UI_COPY = {
  en: {
    metaTitleSuffix: "Best Alternative in 2026 | NNH AI Studio",
    metaDescriptionPrefix: "Compare NNH AI Studio with",
    metaDescriptionSuffix:
      "and see which local SEO platform is the better fit for review automation, GBP management, and multi-location growth.",
    home: "Home",
    compare: "Compare",
    alternative: "Alternative",
    ctaPrimary: "Try NNH AI Studio Free",
    whySwitch: "Why Switch from {tool}?",
    topFeaturesTitle: "What You Get with NNH AI Studio",
    topFeaturesDescription:
      "Features that make NNH AI Studio a stronger fit for local businesses and agencies.",
    pricingComparison: "Pricing: NNH AI Studio vs {tool}",
    ctaDescriptionPrefix:
      "Start your free trial today. No credit card required. See why businesses are choosing NNH AI Studio over",
    ctaDescriptionSuffix: ".",
    viewAllComparisons: "View All Comparisons",
    schemaDescriptionPrefix: "Best",
    schemaDescriptionSuffix: "alternative for local SEO and GBP management",
  },
  ar: {
    metaTitleSuffix: "أفضل بديل في 2026 | NNH AI Studio",
    metaDescriptionPrefix: "قارن بين NNH AI Studio و",
    metaDescriptionSuffix:
      "واكتشف المنصة الأنسب لأتمتة الرد على المراجعات وإدارة Google Business Profile ونمو الفروع المتعددة.",
    home: "الرئيسية",
    compare: "المقارنة",
    alternative: "بديل",
    ctaPrimary: "جرّب NNH AI Studio مجانًا",
    whySwitch: "لماذا الانتقال من {tool}؟",
    topFeaturesTitle: "ما الذي ستحصل عليه مع NNH AI Studio",
    topFeaturesDescription:
      "ميزات تجعل NNH AI Studio خيارًا أقوى للشركات المحلية والوكالات.",
    pricingComparison: "الأسعار: NNH AI Studio مقابل {tool}",
    ctaDescriptionPrefix:
      "ابدأ تجربتك المجانية اليوم. لا حاجة لبطاقة ائتمان. اكتشف لماذا تختار الشركات NNH AI Studio بدل",
    ctaDescriptionSuffix: ".",
    viewAllComparisons: "عرض جميع المقارنات",
    schemaDescriptionPrefix: "أفضل بديل لـ",
    schemaDescriptionSuffix: "للسيو المحلي وإدارة الملف التجاري على Google",
  },
} as const;

export function getAlternativesUiCopy(
  locale: AlternativesLocale,
): (typeof ALTERNATIVES_UI_COPY)[AlternativesLocale] {
  return ALTERNATIVES_UI_COPY[locale];
}

export function formatAlternativeLabel(
  tool: string,
  locale: AlternativesLocale,
): string {
  const copy = getAlternativesUiCopy(locale);
  return `${tool} ${copy.alternative}`;
}

export function formatAlternativeTemplate(
  template: string,
  tool: string,
): string {
  return template.replace("{tool}", tool);
}
