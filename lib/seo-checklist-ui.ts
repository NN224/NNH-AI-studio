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
      title:
        "قائمة تحقق تحسين نتائج البحث المحلية المجانية 2026 | NNH AI Studio",
      description:
        "قائمة تفاعلية تضم أكثر من 50 عنصرًا لتحسين نتائج البحث المحلية. تابع مستوى تقدّمك في تحسين \"الملف التجاري على Google\"، والموقع الإلكتروني، والمراجعات، وبيانات المؤسسة، والمحتوى.",
      keywords: [
        "قائمة تحسين نتائج البحث المحلية",
        "تدقيق نتائج البحث المحلية",
        "قائمة تحقق \"الملف التجاري على Google\"",
        "تحسين نتائج البحث المحلية",
        "قائمة تحسين محركات البحث 2026",
        "دليل تحسين نتائج البحث المحلية",
      ],
      openGraphTitle:
        "قائمة تحقق تحسين نتائج البحث المحلية المجانية 2026 | NNH AI Studio",
      openGraphDescription:
        "قائمة تفاعلية تضم أكثر من 50 عنصرًا لتحسين نتائج البحث المحلية عبر 6 فئات لمتابعة مستوى تقدّمك.",
      twitterTitle: "قائمة تحقق تحسين نتائج البحث المحلية المجانية 2026",
      twitterDescription:
        "قائمة تفاعلية تضم أكثر من 50 عنصرًا لتحسين نتائج البحث المحلية لمتابعة مستوى تقدّمك وتصديره.",
      schemaName: "قائمة تحقق تحسين نتائج البحث المحلية 2026",
      schemaDescription:
        "قائمة تفاعلية مجانية تضم أكثر من 50 عنصرًا عبر 6 فئات لتحسين نتائج البحث المحلية. تتيح لك متابعة مستوى تقدّمك، والاطلاع على إرشادات التنفيذ، والتصدير بصيغة PDF.",
    },
    heroBadge: "{count} عنصرًا - يتمّ الحفظ تلقائيًا في متصفّحك",
    heroTitle: "قائمة",
    heroHighlight: "تحسين نتائج البحث المحلية 2026",
    heroDescription:
      "تابع مستوى تقدّمك في تحسين نتائج البحث المحلية عبر {count} عنصرًا موزعة على 6 فئات، مع حفظ مستوى تقدّمك تلقائيًا.",
    overallProgress: "مستوى التقدّم الإجمالي",
    exportPdf: "تصدير بصيغة PDF",
    reset: "إعادة ضبط",
    completed: "تمّ إنجاز {done} من أصل {total}",
    howTo: "طريقة التنفيذ",
    howToPrefix: "طريقة التنفيذ:",
    ctaTitle: "هل تريد أتمتة تحسين نتائج البحث المحلية؟",
    ctaDescription:
      "يتولى NNH AI Studio إدارة \"الملف التجاري على Google\" تلقائيًا، مع توفير ردود مدعومة بالذكاء الاصطناعي على المراجعات، وجدولة المشاركات، ومتابعة الأداء، وغير ذلك الكثير.",
    ctaPrimary: "جرِّب NNH AI Studio مجانًا",
    ctaSecondary: "مزيد من المعلومات",
    resetTitle: "هل تريد إعادة ضبط مستوى التقدّم؟",
    resetDescription:
      "سيؤدي هذا الإجراء إلى إلغاء اختيار جميع العناصر وإعادة ضبط مستوى التقدّم إلى 0%، ولا يمكن التراجع عن هذا الإجراء.",
    resetAll: "إعادة ضبط الكل",
    cancel: "إلغاء",
    pdf: {
      title: "قائمة تحسين نتائج البحث المحلية لعام 2026",
      dateLabel: "التاريخ",
      progressLabel: "مستوى التقدّم",
      overallProgressLabel: "مستوى التقدّم الإجمالي",
      automateTitle: "هل تريد أتمتة تحسين نتائج البحث المحلية؟",
      automateDescription:
        "جرِّب NNH AI Studio لإدارة تحسين نتائج البحث المحلية بالذكاء الاصطناعي.",
      visitLink: "انتقِل إلى https://nnh.ae",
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
