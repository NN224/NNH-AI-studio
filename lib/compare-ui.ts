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
    hubMetaTitle: "قارن NNH AI Studio بالمنافسين | مقارنة أدوات السيو المحلي",
    hubMetaDescription:
      "قارن NNH AI Studio مع أدوات السيو المحلي الشائعة مثل Localo وBrightLocal وBirdeye عبر مقارنة مباشرة تساعدك على اختيار الأنسب لنشاطك.",
    hubBadge: "مركز المقارنات",
    hubHeroPrefix: "NNH AI Studio مقابل",
    hubHeroHighlight: "المنافسين",
    hubHeroDescription:
      "تعرّف كيف يقارن NNH AI Studio مع أدوات السيو المحلي وإدارة Google Business Profile عبر مقارنات مباشرة وواضحة تساعدك على اتخاذ القرار الصحيح.",
    viewComparison: "عرض المقارنة",
    whyChooseTitle: "لماذا تختار NNH AI Studio؟",
    whyChooseDescription:
      "يساعد NNH AI Studio أصحاب المنشآت في الإمارات على إدارة ملفهم التجاري على Google بردود ذكية على المراجعات بالعربية والإنجليزية، ونشر الفعاليات والعروض، ومتابعة الأداء — باقة مجانية، أو باقة Pro بسعر 19 دولارًا شهريًا.",
    tryFree: "جرّب NNH AI Studio مجانًا",
    compareMetaTitle: "ما هي أداة السيو المحلي الأفضل؟",
    yes: "نعم",
    no: "لا",
    partial: "جزئي",
    comingSoon: "قريبًا",
    home: "الرئيسية",
    compare: "المقارنة",
    featureComparison: "مقارنة الميزات",
    feature: "الميزة",
    keyDifferences: "أهم الفروقات",
    pricingComparison: "مقارنة الأسعار",
    whoShouldChooseNnh: "من المناسب له اختيار NNH AI Studio؟",
    whoShouldChooseCompetitorPrefix: "من المناسب له اختيار",
    faqTitle: "الأسئلة الشائعة",
    ctaTitle: "جاهز لتجربة NNH AI Studio؟",
    ctaDescriptionPrefix:
      "ابدأ اليوم مجانًا بفرع واحد و15 ردًا ذكيًا شهريًا على المراجعات. قارن",
    ctaDescriptionSuffix: "مع NNH AI Studio.",
    viewAllComparisons: "عرض جميع المقارنات",
  },
} as const;

export function getCompareUiCopy(
  locale: CompareLocale,
): (typeof COMPARE_UI_COPY)[CompareLocale] {
  return COMPARE_UI_COPY[locale];
}
