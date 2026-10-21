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
      title: "أداة مجانية لتدقيق \"الملف التجاري على Google\" | NNH AI Studio",
      description:
        "دقِّق ملفك التجاري على Google مجانًا، واحصل على توصيات عملية لتحسين ظهورك في نتائج البحث المحلية والارتقاء بترتيبك في \"خرائط Google\".",
      keywords: [
        "تدقيق \"الملف التجاري على Google\"",
        "أداة تدقيق الملف التجاري",
        "تدقيق نتائج البحث المحلية",
        "تحسين \"الملف التجاري على Google\"",
        "الترتيب في \"خرائط Google\"",
        "تحسين نتائج البحث المحلية",
      ],
      openGraphTitle:
        "أداة مجانية لتدقيق \"الملف التجاري على Google\" | NNH AI Studio",
      openGraphDescription:
        "دقِّق ملفك التجاري على Google مجانًا، واحصل على توصيات عملية لتحسين ظهورك في نتائج البحث المحلية والارتقاء بترتيبك في \"خرائط Google\".",
      twitterTitle: "أداة مجانية لتدقيق \"الملف التجاري على Google\"",
      twitterDescription:
        "دقِّق ملفك التجاري على Google مجانًا، واحصل على توصيات عملية لتحسين ظهورك في نتائج البحث المحلية.",
      schemaName: "أداة تدقيق \"الملف التجاري على Google\"",
      schemaDescription:
        "أداة مجانية لتدقيق ملفك التجاري على Google والحصول على توصيات عملية لتحسين ترتيبك في نتائج البحث المحلية.",
    },
    faqTitle: "الأسئلة الشائعة",
    faqs: [
      {
        question: "ما المقصود بتدقيق \"الملف التجاري على Google\"؟",
        answer:
          "تدقيق \"الملف التجاري على Google\" هو مراجعة منظّمة لبيانات مؤسستك على Google، بما في ذلك مدى اكتمال البيانات، والفئات، والصور، والمراجعات، ومستوى النشاط، وعوامل تحسين نتائج البحث المحلية الأخرى.",
      },
      {
        question: "كيف يمكنني تدقيق ملفي التجاري على Google؟",
        answer:
          "استخدِم الأداة للبحث عن مؤسستك أو أدخِل بياناتها يدويًا، ثمّ أكمِل قائمة التحقق المكوّنة من 20 نقطة لتصلك نتيجة التدقيق مع توصيات مرتبة حسب الأولوية.",
      },
      {
        question: "هل أداة التدقيق هذه مجانية؟",
        answer:
          "نعم، يمكنك استخدام أداة التدقيق مجانًا بالكامل دون الحاجة إلى الاشتراك، وتتضمّن الأداة تقرير PDF متاحًا للتنزيل.",
      },
      {
        question: "كم مرة ينبغي لي تدقيق ملفي التجاري على Google؟",
        answer:
          "مرة واحدة على الأقل كل ثلاثة أشهر، ومباشرةً بعد إجراء تغييرات كبيرة على الملف التجاري، أو عند حدوث انخفاض ملحوظ في الترتيب، أو تلقّي عدد من المراجعات السلبية.",
      },
      {
        question: "ما العوامل التي تؤثر في ترتيب \"الملف التجاري على Google\"؟",
        answer:
          "تشمل أهم العوامل مدى الصلة، والمسافة، والشهرة، ودقة الفئة، وعدد المراجعات وجودتها، ومعدل نشر المشاركات، وحداثة الصور، وتطابق الاسم والعنوان ورقم الهاتف.",
      },
    ],
    heroBadge: "أداة تدقيق مجانية - قائمة تحقق من 20 نقطة",
    heroTitle: "أداة تدقيق",
    heroHighlight: "\"الملف التجاري على Google\"",
    heroDescription:
      "احصل على تدقيق شامل ومجاني لملفك التجاري على Google، يتضمّن توصيات عملية للارتقاء بترتيبك في \"خرائط Google\".",
    businessNameLabel: "اسم المؤسسة",
    cityLabel: "المدينة / الموقع الجغرافي",
    searchBusinessLabel: "ابحث عن مؤسستك",
    businessNamePlaceholder: "مثال: مقهى Joe",
    cityPlaceholder: "مثال: دبي، الإمارات",
    searchBusinessPlaceholder: "ابحث عن اسم مؤسستك...",
    searchInstead: "ابحث عن مؤسستك بدلًا من ذلك",
    manualInstead: "أدخِل البيانات يدويًا بدلًا من ذلك",
    startFreeAudit: "بدء التدقيق مجانًا",
    noSignup: "لا يلزم الاشتراك",
    free: "مجانًا 100%",
    pdfIncluded: "يتضمّن تقرير PDF",
    back: "رجوع",
    auditProfileTitle: "دقِّق ملفك التجاري",
    auditProfileDescription:
      "حدِّد كل عنصر ينطبق على ملفك التجاري على Google للحصول على نتائج دقيقة.",
    itemsChecked: "عنصر تمّ تحديده",
    scoreLabel: "النتيجة",
    highImpact: "تأثير كبير",
    autoDetected: "تمّ رصده تلقائيًا",
    autoDetectedTitle: "تمّ رصده تلقائيًا من ملفك التجاري على Google",
    viewResults: "عرض النتائج",
    editAnswers: "تعديل الإجابات",
    reviewCountSuffix: "مراجعة",
    photoCountSuffix: "صورة",
    viewOnGoogleMaps: "عرض في \"خرائط Google\"",
    resultsTitlePrefix: "نتائج تدقيق",
    topRecommendations: "أهم التوصيات",
    nothingCheckedYet:
      "لم يتمّ تحديد أي عنصر بعد. أجِب عن البنود أدناه لتظهر نتيجتك هنا.",
    partialResultMessage:
      "تمّ احتساب النتيجة بالاستناد إلى {done} من أصل {total} نقطة تمكّنا من فحصها عبر بيانات Google العلنية. أمّا بقية النقاط، فلا تظهر إلا لمالك الملف التجاري.",
    notCheckedTitle: "لم يتمّ فحصها بعد ({count})",
    notCheckedBody:
      "لا يعرض Google هذه البيانات إلا لمالك الملف التجاري. اربط ملفك التجاري ليفحصها NNH AI Studio نيابةً عنك، أو أجِب عنها بنفسك أدناه.",
    answerYourself: "سأجيب عنها بنفسي",
    categoryLabel: "الفئة",
    highPriority: "أولوية عالية",
    mediumPriority: "أولوية متوسطة",
    lowPriority: "أولوية منخفضة",
    downloadPdf: "تنزيل تقرير PDF",
    ctaTitle: "هل ترغب في أتمتة هذه المهام بالكامل؟",
    ctaDescription:
      "يتولى NNH AI Studio إدارة ملفك التجاري على Google تلقائيًا، مع توفير ردود مدعومة بالذكاء الاصطناعي على المراجعات، وجدولة المشاركات، ومتابعة الأداء، وغير ذلك الكثير.",
    ctaPrimary: "جرِّب NNH AI Studio مجانًا",
    ctaSecondary: "مزيد من المعلومات",
    downloadReport: "تنزيل التقرير",
    downloadReportDescription:
      "يمكنك إدخال بريدك الإلكتروني اختياريًا لتصلك نصائح وتحديثات لتحسين محركات البحث، أو تخطِّ ذلك والتنزيل مباشرةً.",
    emailPlaceholder: "your@email.com (اختياري)",
    submitAndDownload: "إرسال وتنزيل",
    skip: "تخطٍّ",
    pdf: {
      reportTitle: "تقرير تدقيق \"الملف التجاري على Google\"",
      businessLabel: "المؤسسة",
      locationLabel: "الموقع الجغرافي",
      dateLabel: "التاريخ",
      ratingLabel: "التقييم",
      overallScoreLabel: "النتيجة الإجمالية",
      gradeLabel: "التقدير",
      automateTitle: "هل تريد أتمتة إدارة ملفك التجاري؟",
      automateDescription:
        "جرِّب NNH AI Studio: ردود على المراجعات مدعومة بالذكاء الاصطناعي، ونشر تلقائي للمشاركات، وغير ذلك الكثير.",
      visitLink: "انتقِل إلى https://nnh.ae",
    },
  },
};

export function getGbpAuditUiCopy(locale: GbpAuditLocale): GbpAuditUiCopy {
  return GBP_AUDIT_UI_COPY[locale];
}
