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
      "Get started free today with 1 location and 15 AI review replies per month. See how venue owners use NNH AI Studio instead of",
    ctaDescriptionSuffix: ".",
    viewAllComparisons: "View All Comparisons",
    schemaDescriptionPrefix: "Best",
    schemaDescriptionSuffix: "alternative for local SEO and GBP management",
  },
  ar: {
    metaTitleSuffix: "أفضل أداة بديلة في عام 2026 | NNH AI Studio",
    metaDescriptionPrefix: "قارِن بين NNH AI Studio و",
    metaDescriptionSuffix:
      "لمعرفة المنصة الأنسب لمؤسستك في أتمتة الردّ على المراجعات، وإدارة \"الملف التجاري على Google\"، وتنمية المؤسسات المتعددة.",
    home: "الصفحة الرئيسية",
    compare: "المقارنة",
    alternative: "بديل",
    ctaPrimary: "جرِّب NNH AI Studio مجانًا",
    whySwitch: "لماذا الانتقال من {tool}؟",
    topFeaturesTitle: "الميزات التي تحصل عليها مع NNH AI Studio",
    topFeaturesDescription:
      "ميزات تجعل NNH AI Studio الخيار الأنسب للمؤسسات المحلية والوكالات.",
    pricingComparison: "مقارنة الأسعار: NNH AI Studio مقابل {tool}",
    ctaDescriptionPrefix:
      "ابدأ مجانًا اليوم مع مؤسسة واحدة و15 ردًا شهريًا بالذكاء الاصطناعي على المراجعات. تعرّف على سبب استخدام أصحاب المؤسسات لـ NNH AI Studio بديلًا عن",
    ctaDescriptionSuffix: ".",
    viewAllComparisons: "عرض جميع المقارنات",
    schemaDescriptionPrefix: "أفضل بديل لـ",
    schemaDescriptionSuffix:
      "لتحسين محركات البحث المحلية وإدارة \"الملف التجاري على Google\"",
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
