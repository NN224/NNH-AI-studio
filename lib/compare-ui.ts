export type CompareLocale = "en" | "ar";

const COMPARE_UI_COPY = {
  en: {
    hubMetaTitle:
      "Compare NNH AI Studio vs Competitors | Local SEO Tool Comparison",
    hubMetaDescription:
      "Compare NNH AI Studio with popular local SEO tools like Localo, BrightLocal, and Birdeye. Feature-by-feature comparison to help you choose the best tool for your business.",
    hubBadge: "Comparison Hub",
    hubHeroPrefix: "NNH AI Studio vs",
    hubHeroHighlight: "The Competition",
    hubHeroDescription:
      "See how NNH AI Studio compares to popular local SEO and GBP management tools. Honest, feature-by-feature comparisons to help you make the right choice.",
    viewComparison: "View comparison",
    whyChooseTitle: "Why Choose NNH AI Studio?",
    whyChooseDescription:
      "NNH AI Studio helps venue owners in the UAE manage Google Business Profile with AI review replies in Arabic and English, posts with events and offers, and performance insights — starting free, or Pro at $19/month.",
    tryFree: "Try NNH AI Studio Free",
    compareMetaTitle: "Which Local SEO Tool is Better?",
    yes: "Yes",
    no: "No",
    partial: "Partial",
    comingSoon: "Coming Soon",
    home: "Home",
    compare: "Compare",
    featureComparison: "Feature Comparison",
    feature: "Feature",
    keyDifferences: "Key Differences",
    pricingComparison: "Pricing Comparison",
    whoShouldChooseNnh: "Who Should Choose NNH AI Studio?",
    whoShouldChooseCompetitorPrefix: "Who Should Choose",
    faqTitle: "Frequently Asked Questions",
    ctaTitle: "Ready to Try NNH AI Studio?",
    ctaDescriptionPrefix:
      "Get started today. Free tier includes 1 location and 15 AI review replies per month. Compare",
    ctaDescriptionSuffix: "with NNH AI Studio.",
    viewAllComparisons: "View All Comparisons",
  },
  ar: {
    hubMetaTitle:
      "مقارنة بين NNH AI Studio والأدوات المنافسة | مقارنة أدوات تحسين محركات البحث المحلية",
    hubMetaDescription:
      "قارِن بين NNH AI Studio وأدوات تحسين محركات البحث المحلية الشائعة مثل Localo وBrightLocal وBirdeye. مقارنة تفصيلية للميزات لمساعدتك على اختيار الأداة الأنسب لمؤسستك.",
    hubBadge: "مركز المقارنات",
    hubHeroPrefix: "NNH AI Studio مقابل",
    hubHeroHighlight: "الأدوات المنافسة",
    hubHeroDescription:
      "تعرّف على وجه المقارنة بين NNH AI Studio وأدوات إدارة \"الملف التجاري على Google\" وتحسين محركات البحث المحلية الشائعة، من خلال مقارنات دقيقة لكل ميزة لمساعدتك على اتخاذ القرار الأنسب.",
    viewComparison: "عرض المقارنة",
    whyChooseTitle: "لماذا تختار NNH AI Studio؟",
    whyChooseDescription:
      "يساعد NNH AI Studio أصحاب المؤسسات في الإمارات على إدارة \"الملف التجاري على Google\" من خلال الردّ على المراجعات بالذكاء الاصطناعي باللغتين العربية والإنجليزية، ونشر المشاركات التي تتضمن الأحداث والعروض، ومتابعة الأداء. يمكنك البدء مجانًا، أو الترقية إلى باقة Pro مقابل 19 دولارًا شهريًا.",
    tryFree: "جرِّب NNH AI Studio مجانًا",
    compareMetaTitle: "أيّ أداة لتحسين محركات البحث المحلية هي الأفضل؟",
    yes: "نعم",
    no: "لا",
    partial: "جزئيًا",
    comingSoon: "قريبًا",
    home: "الصفحة الرئيسية",
    compare: "المقارنة",
    featureComparison: "مقارنة الميزات",
    feature: "الميزة",
    keyDifferences: "أهم الفروق",
    pricingComparison: "مقارنة الأسعار",
    whoShouldChooseNnh: "من ينبغي له اختيار NNH AI Studio؟",
    whoShouldChooseCompetitorPrefix: "من ينبغي له اختيار",
    faqTitle: "الأسئلة الشائعة",
    ctaTitle: "هل أنت مستعد لتجرِبة NNH AI Studio؟",
    ctaDescriptionPrefix:
      "ابدأ اليوم مجانًا مع مؤسسة واحدة و15 ردًا شهريًا بالذكاء الاصطناعي على المراجعات. قارِن بين",
    ctaDescriptionSuffix: "وNNH AI Studio.",
    viewAllComparisons: "عرض جميع المقارنات",
  },
} as const;

export function getCompareUiCopy(
  locale: CompareLocale,
): (typeof COMPARE_UI_COPY)[CompareLocale] {
  return COMPARE_UI_COPY[locale];
}
