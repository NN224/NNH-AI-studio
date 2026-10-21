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
      "أدلة إرشادية متخصصة حول إدارة \"الملف التجاري على Google\"، وتحسين محركات البحث المحلية، والردّ على المراجعات بالذكاء الاصطناعي، وإدارة المؤسسات المتعددة.",
    metaTitle: "المدونة — أدلة ونصائح تحسين محركات البحث المحلية",
    metaDescription:
      "أدلة إرشادية متخصصة حول إدارة \"الملف التجاري على Google\"، وتحسين محركات البحث المحلية، والردّ على المراجعات بالذكاء الاصطناعي، وإدارة المؤسسات المتعددة.",
    allCategories: "الكل",
    noPosts: "لا توجد مقالات حتى الآن. يُرجى التحقق مرة أخرى قريبًا.",
    home: "الصفحة الرئيسية",
    blog: "المدونة",
    updated: "تمّ التحديث في",
    by: "بقلم",
    readTimeSuffix: "دقيقة للقراءة",
    tableOfContents: "جدول المحتويات",
    relatedPosts: "مقالات ذات صلة",
    ctaTitle: "هل أنت مستعد لأتمتة تحسين محركات البحث المحلية؟",
    ctaDescription:
      "انضم إلى آلاف المؤسسات التي تستخدم NNH AI Studio لإدارة \"الملف التجاري على Google\"، وأتمتة الردّ على المراجعات، وتعزيز الترتيب في نتائج البحث المحلية.",
    ctaButton: "جرِّب NNH AI Studio مجانًا",
    backToPosts: "الرجوع إلى جميع المقالات",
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
    "local-seo": "تحسين محركات البحث المحلية",
    "google-business": "\"الملف التجاري على Google\"",
    reviews: "المراجعات",
    "review-management": "إدارة المراجعات",
    "ai-automation": "الأتمتة بالذكاء الاصطناعي",
    "multi-location": "المؤسسات المتعددة",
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
  if (locale === "ar") {
    // Arabic counted noun: 1 دقيقة، 2 دقيقتان، 3-10 دقائق، 11+ دقيقة.
    const unit =
      readingTime === 2
        ? "دقيقتان"
        : readingTime >= 3 && readingTime <= 10
          ? "دقائق"
          : "دقيقة";
    return `${readingTime} ${unit} للقراءة`;
  }
  return `${readingTime} ${copy.readTimeSuffix}`;
}
