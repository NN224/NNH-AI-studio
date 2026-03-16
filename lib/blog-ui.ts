export type BlogLocale = "en" | "ar";

const BLOG_COPY = {
  en: {
    headerTitle: "Blog",
    headerDescription:
      "Expert guides on Google Business Profile management, local SEO, AI review responses, and multi-location optimization.",
    metaTitle: "Blog — Local SEO Guides & Tips",
    metaDescription:
      "Expert guides on Google Business Profile management, local SEO, AI review responses, and multi-location optimization.",
    allCategories: "All",
    noPosts: "No posts yet. Check back soon!",
    home: "Home",
    blog: "Blog",
    updated: "Updated",
    by: "By",
    readTimeSuffix: "min read",
    tableOfContents: "Table of Contents",
    relatedPosts: "Related Posts",
    ctaTitle: "Ready to automate your Local SEO?",
    ctaDescription:
      "Join thousands of businesses using NNH AI Studio to manage their Google Business Profile, automate review responses, and boost local rankings.",
    ctaButton: "Try NNH AI Studio free",
    backToPosts: "Back to all posts",
  },
  ar: {
    headerTitle: "المدونة",
    headerDescription:
      "أدلة عملية لإدارة ملف Google Business Profile وتحسين السيو المحلي وأتمتة الرد على المراجعات وإدارة الفروع المتعددة.",
    metaTitle: "المدونة — أدلة ونصائح السيو المحلي",
    metaDescription:
      "أدلة عملية لإدارة ملف Google التجاري وتحسين السيو المحلي والردود الذكية على المراجعات وتحسين أداء الفروع المتعددة.",
    allCategories: "الكل",
    noPosts: "لا توجد مقالات بعد. عد قريبًا.",
    home: "الرئيسية",
    blog: "المدونة",
    updated: "آخر تحديث",
    by: "بواسطة",
    readTimeSuffix: "دقيقة قراءة",
    tableOfContents: "جدول المحتويات",
    relatedPosts: "مقالات ذات صلة",
    ctaTitle: "جاهز لأتمتة السيو المحلي؟",
    ctaDescription:
      "انضم إلى الشركات التي تستخدم NNH AI Studio لإدارة ملفها التجاري على Google وأتمتة الرد على المراجعات وتحسين ظهورها المحلي.",
    ctaButton: "جرّب NNH AI Studio مجانًا",
    backToPosts: "العودة إلى جميع المقالات",
  },
} as const;

const BLOG_CATEGORY_LABELS: Record<BlogLocale, Record<string, string>> = {
  en: {
    "local-seo": "Local SEO",
    "google-business": "Google Business",
    reviews: "Reviews",
    "review-management": "Review Management",
    "ai-automation": "AI Automation",
    "multi-location": "Multi-Location",
    general: "General",
  },
  ar: {
    "local-seo": "السيو المحلي",
    "google-business": "ملف Google التجاري",
    reviews: "المراجعات",
    "review-management": "إدارة المراجعات",
    "ai-automation": "الأتمتة بالذكاء الاصطناعي",
    "multi-location": "إدارة الفروع المتعددة",
    general: "عام",
  },
};

export function getBlogUiCopy(
  locale: BlogLocale,
): (typeof BLOG_COPY)[BlogLocale] {
  return BLOG_COPY[locale];
}

export function getBlogCategoryLabel(
  category: string,
  locale: BlogLocale,
): string {
  return BLOG_CATEGORY_LABELS[locale][category] ?? category;
}

export function getBlogReadTimeLabel(
  readingTime: number,
  locale: BlogLocale,
): string {
  const copy = getBlogUiCopy(locale);
  return `${readingTime} ${copy.readTimeSuffix}`;
}
