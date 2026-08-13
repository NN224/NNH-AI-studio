export type GbpAuditLocale = "en" | "ar";

interface GbpAuditFaq {
  question: string;
  answer: string;
}

interface GbpAuditUiCopy {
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
  faqTitle: string;
  faqs: GbpAuditFaq[];
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroDescription: string;
  businessNameLabel: string;
  cityLabel: string;
  searchBusinessLabel: string;
  businessNamePlaceholder: string;
  cityPlaceholder: string;
  searchBusinessPlaceholder: string;
  searchInstead: string;
  manualInstead: string;
  startFreeAudit: string;
  noSignup: string;
  free: string;
  pdfIncluded: string;
  back: string;
  auditProfileTitle: string;
  auditProfileDescription: string;
  itemsChecked: string;
  scoreLabel: string;
  highImpact: string;
  autoDetected: string;
  autoDetectedTitle: string;
  viewResults: string;
  editAnswers: string;
  reviewCountSuffix: string;
  photoCountSuffix: string;
  viewOnGoogleMaps: string;
  resultsTitlePrefix: string;
  topRecommendations: string;
  nothingCheckedYet: string;
  partialResultMessage: string;
  notCheckedTitle: string;
  notCheckedBody: string;
  answerYourself: string;
  categoryLabel: string;
  highPriority: string;
  mediumPriority: string;
  lowPriority: string;
  downloadPdf: string;
  ctaTitle: string;
  ctaDescription: string;
  ctaPrimary: string;
  ctaSecondary: string;
  downloadReport: string;
  downloadReportDescription: string;
  emailPlaceholder: string;
  submitAndDownload: string;
  skip: string;
  pdf: {
    reportTitle: string;
    businessLabel: string;
    locationLabel: string;
    dateLabel: string;
    ratingLabel: string;
    overallScoreLabel: string;
    gradeLabel: string;
    automateTitle: string;
    automateDescription: string;
    visitLink: string;
  };
}

const GBP_AUDIT_UI_COPY: Record<GbpAuditLocale, GbpAuditUiCopy> = {
  en: {
    metadata: {
      title: "Free Google Business Profile Audit Tool | NNH AI Studio",
      description:
        "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO and rank higher on Google Maps.",
      keywords: [
        "google business profile audit",
        "gbp audit tool",
        "google my business audit",
        "local SEO audit",
        "GBP optimization",
        "google maps ranking",
        "business profile checker",
        "local search optimization",
      ],
      openGraphTitle: "Free Google Business Profile Audit Tool | NNH AI Studio",
      openGraphDescription:
        "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO and rank higher on Google Maps.",
      twitterTitle: "Free Google Business Profile Audit Tool",
      twitterDescription:
        "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO.",
      schemaName: "Google Business Profile Audit Tool",
      schemaDescription:
        "Free tool to audit your Google Business Profile and get actionable recommendations to improve your local SEO rankings.",
    },
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        question: "What is a Google Business Profile audit?",
        answer:
          "A Google Business Profile audit is a structured review of your listing on Google, including completeness, categories, photos, reviews, activity, and other local SEO signals.",
      },
      {
        question: "How do I audit my Google Business Profile?",
        answer:
          "Use the tool to search for your business or enter it manually, then complete the 20-point checklist. You will receive a score and prioritized recommendations.",
      },
      {
        question: "Is this audit tool free?",
        answer:
          "Yes. The audit tool is completely free to use, with no signup required, and includes a downloadable PDF report.",
      },
      {
        question: "How often should I audit my Google Business Profile?",
        answer:
          "At least once every quarter, and immediately after major profile changes, a noticeable ranking drop, or a wave of negative reviews.",
      },
      {
        question: "What affects my Google Business Profile ranking?",
        answer:
          "The biggest factors include relevance, distance, prominence, category accuracy, review volume and quality, posting activity, photo freshness, and NAP consistency.",
      },
    ],
    heroBadge: "Free Audit Tool - 20-Point Checklist",
    heroTitle: "Google Business Profile",
    heroHighlight: "Audit Tool",
    heroDescription:
      "Get a free, comprehensive audit of your Google Business Profile with actionable recommendations to rank higher on Google Maps.",
    businessNameLabel: "Business Name",
    cityLabel: "City / Location",
    searchBusinessLabel: "Find Your Business",
    businessNamePlaceholder: "e.g., Joe's Coffee Shop",
    cityPlaceholder: "e.g., Dubai, UAE",
    searchBusinessPlaceholder: "Search for your business name...",
    searchInstead: "Search for your business instead",
    manualInstead: "Enter manually instead",
    startFreeAudit: "Start Free Audit",
    noSignup: "No sign-up required",
    free: "100% free",
    pdfIncluded: "PDF report included",
    back: "Back",
    auditProfileTitle: "Audit Your Profile",
    auditProfileDescription:
      "Check each item that applies to your Google Business Profile for the most accurate results.",
    itemsChecked: "items checked",
    scoreLabel: "Score",
    highImpact: "HIGH IMPACT",
    autoDetected: "AUTO-DETECTED",
    autoDetectedTitle: "Auto-detected from your Google Business Profile",
    viewResults: "View My Results",
    editAnswers: "Edit Answers",
    reviewCountSuffix: "reviews",
    photoCountSuffix: "photos",
    viewOnGoogleMaps: "View on Google Maps",
    resultsTitlePrefix: "Audit Results for",
    topRecommendations: "Top Recommendations",
    nothingCheckedYet:
      "Nothing has been checked yet — answer the items below and your score appears here.",
    partialResultMessage:
      "Scored on the {done} of {total} points we could check from public Google data. The rest are only visible to the profile owner.",
    notCheckedTitle: "Not checked yet ({count})",
    notCheckedBody:
      "Google only shows these to the profile owner. Connect your profile and NNH AI Studio checks them for you — or answer them yourself below.",
    answerYourself: "Answer these myself",
    categoryLabel: "Category",
    highPriority: "High Priority",
    mediumPriority: "Medium Priority",
    lowPriority: "Low Priority",
    downloadPdf: "Download PDF Report",
    ctaTitle: "Want to Automate All This?",
    ctaDescription:
      "NNH AI Studio automatically manages your Google Business Profile with AI-powered review responses, scheduled posts, performance tracking, and more.",
    ctaPrimary: "Try NNH AI Studio Free",
    ctaSecondary: "Learn More",
    downloadReport: "Download Your Report",
    downloadReportDescription:
      "Optionally enter your email to receive SEO tips and updates, or skip and download immediately.",
    emailPlaceholder: "your@email.com (optional)",
    submitAndDownload: "Submit & Download",
    skip: "Skip",
    pdf: {
      reportTitle: "Google Business Profile Audit Report",
      businessLabel: "Business",
      locationLabel: "Location",
      dateLabel: "Date",
      ratingLabel: "Rating",
      overallScoreLabel: "Overall Score",
      gradeLabel: "Grade",
      automateTitle: "Want to automate your GBP management?",
      automateDescription:
        "Try NNH AI Studio - AI-powered review responses, automated posting, and more.",
      visitLink: "Visit https://nnh.ae",
    },
  },
  ar: {
    metadata: {
      title: "أداة تدقيق Google Business Profile المجانية | NNH AI Studio",
      description:
        "دقّق ملفك التجاري على Google مجانًا واحصل على توصيات عملية لتحسين السيو المحلي ورفع ظهورك على خرائط Google.",
      keywords: [
        "تدقيق Google Business Profile",
        "أداة تدقيق الملف التجاري",
        "تدقيق السيو المحلي",
        "تحسين الظهور على خرائط Google",
      ],
      openGraphTitle:
        "أداة تدقيق Google Business Profile المجانية | NNH AI Studio",
      openGraphDescription:
        "دقّق ملفك التجاري على Google مجانًا واحصل على توصيات عملية لتحسين السيو المحلي.",
      twitterTitle: "أداة تدقيق Google Business Profile",
      twitterDescription:
        "تحقق من ملفك التجاري على Google مجانًا مع توصيات عملية لتحسين ظهوره المحلي.",
      schemaName: "أداة تدقيق Google Business Profile",
      schemaDescription:
        "أداة مجانية لتدقيق ملفك التجاري على Google والحصول على توصيات عملية لتحسين السيو المحلي.",
    },
    faqTitle: "الأسئلة الشائعة",
    faqs: [
      {
        question: "ما هو تدقيق Google Business Profile؟",
        answer:
          "هو مراجعة منظمة لعناصر ملفك التجاري على Google مثل الاكتمال والتصنيفات والصور والمراجعات والنشاط وعوامل السيو المحلي الأخرى.",
      },
      {
        question: "كيف أقوم بتدقيق ملفي التجاري على Google؟",
        answer:
          "ابحث عن نشاطك من خلال الأداة أو أدخله يدويًا، ثم أكمل قائمة التحقق المكونة من 20 نقطة لتحصل على نتيجة وتوصيات مرتبة حسب الأولوية.",
      },
      {
        question: "هل أداة التدقيق هذه مجانية؟",
        answer:
          "نعم، الأداة مجانية بالكامل وبدون تسجيل، وتشمل تقرير PDF قابلًا للتنزيل.",
      },
      {
        question: "كم مرة يجب أن أدقق ملفي التجاري؟",
        answer:
          "يفضل مرة كل ربع سنة على الأقل، وكذلك بعد أي تغييرات كبيرة أو انخفاض ملحوظ في الظهور أو زيادة في المراجعات السلبية.",
      },
      {
        question: "ما الذي يؤثر على ترتيب Google Business Profile؟",
        answer:
          "من أهم العوامل: الصلة، المسافة، الشهرة، دقة التصنيف، حجم وجودة المراجعات، نشاط المنشورات، حداثة الصور، واتساق الاسم والعنوان والهاتف.",
      },
    ],
    heroBadge: "أداة تدقيق مجانية - قائمة من 20 نقطة",
    heroTitle: "أداة تدقيق",
    heroHighlight: "Google Business Profile",
    heroDescription:
      "احصل على تدقيق مجاني وشامل لملفك التجاري على Google مع توصيات عملية تساعدك على الظهور بشكل أفضل على خرائط Google.",
    businessNameLabel: "اسم النشاط",
    cityLabel: "المدينة / الموقع",
    searchBusinessLabel: "ابحث عن نشاطك",
    businessNamePlaceholder: "مثال: Joe's Coffee Shop",
    cityPlaceholder: "مثال: دبي، الإمارات",
    searchBusinessPlaceholder: "ابحث عن اسم نشاطك التجاري...",
    searchInstead: "ابحث عن نشاطك بدلًا من الإدخال اليدوي",
    manualInstead: "أدخل البيانات يدويًا بدلًا من ذلك",
    startFreeAudit: "ابدأ التدقيق المجاني",
    noSignup: "بدون تسجيل",
    free: "مجاني 100%",
    pdfIncluded: "يتضمن تقرير PDF",
    back: "رجوع",
    auditProfileTitle: "دقّق ملفك التجاري",
    auditProfileDescription:
      "حدّد العناصر التي تنطبق على ملفك التجاري في Google للحصول على نتيجة أدق.",
    itemsChecked: "عنصرًا محددًا",
    scoreLabel: "النتيجة",
    highImpact: "تأثير عالٍ",
    autoDetected: "تم اكتشافه تلقائيًا",
    autoDetectedTitle: "تم اكتشافه تلقائيًا من ملفك التجاري على Google",
    viewResults: "عرض النتائج",
    editAnswers: "تعديل الإجابات",
    reviewCountSuffix: "مراجعة",
    photoCountSuffix: "صورة",
    viewOnGoogleMaps: "عرض على خرائط Google",
    resultsTitlePrefix: "نتائج التدقيق لـ",
    topRecommendations: "أهم التوصيات",
    nothingCheckedYet:
      "لم يتم فحص أي شيء بعد — جاوب على البنود بالأسفل وتظهر نتيجتك هنا.",
    partialResultMessage:
      "النتيجة محسوبة على {done} من {total} نقطة قدرنا نفحصها من بيانات Google العامة. الباقي ما بيعرضه Google إلا لصاحب الملف.",
    notCheckedTitle: "لم يتم فحصها بعد ({count})",
    notCheckedBody:
      "هذه النقاط لا يعرضها Google إلا لصاحب الملف. اربط ملفك ويفحصها NNH AI Studio تلقائيًا — أو جاوب عليها بنفسك بالأسفل.",
    answerYourself: "أجاوب عليها بنفسي",
    categoryLabel: "الفئة",
    highPriority: "أولوية عالية",
    mediumPriority: "أولوية متوسطة",
    lowPriority: "أولوية منخفضة",
    downloadPdf: "تنزيل تقرير PDF",
    ctaTitle: "هل تريد أتمتة كل هذا؟",
    ctaDescription:
      "يقوم NNH AI Studio بإدارة ملفك التجاري على Google تلقائيًا مع ردود ذكية على المراجعات ومنشورات مجدولة وتتبع للأداء وأكثر.",
    ctaPrimary: "جرّب NNH AI Studio مجانًا",
    ctaSecondary: "اعرف المزيد",
    downloadReport: "نزّل تقريرك",
    downloadReportDescription:
      "يمكنك إدخال بريدك الإلكتروني اختياريًا لتصلك نصائح وتحديثات السيو، أو التخطي والتنزيل مباشرة.",
    emailPlaceholder: "your@email.com (اختياري)",
    submitAndDownload: "إرسال وتنزيل",
    skip: "تخطي",
    pdf: {
      reportTitle: "تقرير تدقيق Google Business Profile",
      businessLabel: "النشاط",
      locationLabel: "الموقع",
      dateLabel: "التاريخ",
      ratingLabel: "التقييم",
      overallScoreLabel: "النتيجة الإجمالية",
      gradeLabel: "التقدير",
      automateTitle: "هل تريد أتمتة إدارة ملفك التجاري؟",
      automateDescription:
        "جرّب NNH AI Studio مع ردود ذكية على المراجعات ومنشورات تلقائية وأكثر.",
      visitLink: "زر https://nnh.ae",
    },
  },
};

export function getGbpAuditUiCopy(locale: GbpAuditLocale): GbpAuditUiCopy {
  return GBP_AUDIT_UI_COPY[locale];
}
