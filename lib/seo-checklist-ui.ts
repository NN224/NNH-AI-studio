export type SeoChecklistLocale = "en" | "ar";

interface SeoChecklistUiCopy {
  metadata: {
    title: string;
    description: string;
    keywords: string[];
    openGraphTitle: string;
    openGraphDescription: string;
    twitterTitle: string;
    twitterDescription: string;
    schemaName: string;
    schemaDescription: string;
  };
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroDescription: string;
  overallProgress: string;
  exportPdf: string;
  reset: string;
  completed: string;
  howTo: string;
  howToPrefix: string;
  ctaTitle: string;
  ctaDescription: string;
  ctaPrimary: string;
  ctaSecondary: string;
  resetTitle: string;
  resetDescription: string;
  resetAll: string;
  cancel: string;
  pdf: {
    title: string;
    dateLabel: string;
    progressLabel: string;
    overallProgressLabel: string;
    automateTitle: string;
    automateDescription: string;
    visitLink: string;
    fileName: string;
  };
}

const SEO_CHECKLIST_UI_COPY: Record<SeoChecklistLocale, SeoChecklistUiCopy> = {
  en: {
    metadata: {
      title: "Free Local SEO Checklist 2026 | NNH AI Studio",
      description:
        "Interactive local SEO checklist with 50+ items. Track your progress across GBP optimization, on-page SEO, technical SEO, reviews, citations, and content.",
      keywords: [
        "local SEO checklist",
        "local SEO audit",
        "google business profile checklist",
        "local search optimization",
        "SEO checklist 2026",
        "local SEO guide",
      ],
      openGraphTitle: "Free Local SEO Checklist 2026 | NNH AI Studio",
      openGraphDescription:
        "Interactive local SEO checklist with 50+ items. Track your progress across 6 categories.",
      twitterTitle: "Free Local SEO Checklist 2026",
      twitterDescription:
        "Interactive local SEO checklist with 50+ items. Track and export your progress.",
      schemaName: "Local SEO Checklist 2026",
      schemaDescription:
        "Free interactive local SEO checklist with 50+ items across 6 categories. Track your progress, get how-to guides, and export as PDF.",
    },
    heroBadge: "{count} Items - Saves to Your Browser",
    heroTitle: "Local SEO",
    heroHighlight: "Checklist 2026",
    heroDescription:
      "Track your local SEO progress across {count} items in 6 categories. Your progress is saved automatically.",
    overallProgress: "Overall Progress",
    exportPdf: "Export PDF",
    reset: "Reset",
    completed: "{done} of {total} completed",
    howTo: "How to do this",
    howToPrefix: "How to do this:",
    ctaTitle: "Want to Automate Your Local SEO?",
    ctaDescription:
      "NNH AI Studio automates Google Business Profile management with AI-powered review responses, scheduled posts, performance tracking, and more.",
    ctaPrimary: "Try NNH AI Studio Free",
    ctaSecondary: "Learn More",
    resetTitle: "Reset Progress?",
    resetDescription:
      "This will uncheck all items and reset your progress to 0%. This action cannot be undone.",
    resetAll: "Reset All",
    cancel: "Cancel",
    pdf: {
      title: "Local SEO Checklist 2026",
      dateLabel: "Date",
      progressLabel: "Progress",
      overallProgressLabel: "Overall Progress",
      automateTitle: "Want to automate your Local SEO?",
      automateDescription:
        "Try NNH AI Studio - AI-powered local SEO management.",
      visitLink: "Visit https://nnh.ae",
      fileName: "local-seo-checklist-2026.pdf",
    },
  },
  ar: {
    metadata: {
      title: "قائمة السيو المحلي المجانية 2026 | NNH AI Studio",
      description:
        "قائمة تفاعلية للسيو المحلي تضم أكثر من 50 عنصرًا لمتابعة التقدم عبر تحسين الملف التجاري والموقع والتقييمات والدلائل والمحتوى.",
      keywords: [
        "قائمة السيو المحلي",
        "تدقيق السيو المحلي",
        "قائمة Google Business Profile",
        "تحسين الظهور المحلي",
      ],
      openGraphTitle: "قائمة السيو المحلي المجانية 2026 | NNH AI Studio",
      openGraphDescription:
        "قائمة تفاعلية للسيو المحلي تضم أكثر من 50 عنصرًا عبر 6 فئات.",
      twitterTitle: "قائمة السيو المحلي 2026",
      twitterDescription: "تابع تقدّمك في السيو المحلي وصدّر القائمة كملف PDF.",
      schemaName: "قائمة السيو المحلي 2026",
      schemaDescription:
        "أداة مجانية تفاعلية لمتابعة السيو المحلي عبر أكثر من 50 عنصرًا و6 فئات مع إمكانية التصدير PDF.",
    },
    heroBadge: "{count} عنصرًا - تُحفَظ في متصفحك",
    heroTitle: "قائمة",
    heroHighlight: "السيو المحلي 2026",
    heroDescription:
      "تابع تقدّمك في السيو المحلي عبر {count} عنصرًا موزعة على 6 فئات، مع حفظ تلقائي للتقدّم داخل المتصفح.",
    overallProgress: "التقدم العام",
    exportPdf: "تصدير PDF",
    reset: "إعادة ضبط",
    completed: "تم إنجاز {done} من {total}",
    howTo: "طريقة التنفيذ",
    howToPrefix: "طريقة التنفيذ:",
    ctaTitle: "هل تريد أتمتة السيو المحلي؟",
    ctaDescription:
      "يساعدك NNH AI Studio على أتمتة إدارة Google Business Profile مع ردود ذكية على المراجعات ومنشورات مجدولة وتتبع للأداء وأكثر.",
    ctaPrimary: "جرّب NNH AI Studio مجانًا",
    ctaSecondary: "اعرف المزيد",
    resetTitle: "إعادة ضبط التقدم؟",
    resetDescription:
      "سيؤدي هذا إلى إلغاء تحديد كل العناصر وإعادة التقدم إلى 0%. لا يمكن التراجع عن هذا الإجراء.",
    resetAll: "إعادة ضبط الكل",
    cancel: "إلغاء",
    pdf: {
      title: "قائمة السيو المحلي 2026",
      dateLabel: "التاريخ",
      progressLabel: "التقدم",
      overallProgressLabel: "التقدم العام",
      automateTitle: "هل تريد أتمتة السيو المحلي؟",
      automateDescription:
        "جرّب NNH AI Studio لإدارة السيو المحلي بالذكاء الاصطناعي.",
      visitLink: "زر https://nnh.ae",
      fileName: "seo-checklist-2026.pdf",
    },
  },
};

export function getSeoChecklistUiCopy(
  locale: SeoChecklistLocale,
): SeoChecklistUiCopy {
  return SEO_CHECKLIST_UI_COPY[locale];
}

export function formatSeoChecklistTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return Object.entries(values).reduce(
    (result, [key, value]) =>
      result.replace(new RegExp(`\\{${key}\\}`, "g"), String(value)),
    template,
  );
}
