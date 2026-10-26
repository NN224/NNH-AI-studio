type ChangeType = "new" | "improved" | "fix" | "breaking";

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface ChangelogItem {
  type: ChangeType;
  title: LocalizedText;
  description?: LocalizedText;
}

export interface ChangelogEntry {
  version: string;
  title: LocalizedText;
  /** ISO date, formatted per locale on render. */
  date: string;
  isCurrent?: boolean;
  changes: ChangelogItem[];
}

// Customer-facing releases only: what a venue owner can see or use, newest first.
export const changelogData: ChangelogEntry[] = [
  {
    version: "v2.0",
    title: { en: "A clearer workspace", ar: "مساحة عمل أوضح" },
    date: "2026-10-26",
    isCurrent: true,
    changes: [
      {
        type: "new",
        title: { en: "Overview at a glance", ar: "نظرة عامة شاملة" },
        description: {
          en: "One card per section, each with a clear verdict and a link to act, so you can see how your profile is doing without switching tabs.",
          ar: "بطاقة لكل قسم مع حكم واضح ورابط للإجراء، لتعرف حالة ملفك التجاري دون التنقّل بين التبويبات.",
        },
      },
      {
        type: "new",
        title: {
          en: "Ready replies and bulk thanks",
          ar: "ردود جاهزة وشكر جماعي",
        },
        description: {
          en: "Every review card offers a ready reply in the reviewer's language, and star-only reviews can be thanked together in one step.",
          ar: "تعرض كل بطاقة مراجعة ردًّا جاهزًا بلغة صاحب المراجعة، ويمكن شكر المراجعات التي تحمل تقييمًا دون تعليق دفعة واحدة.",
        },
      },
      {
        type: "new",
        title: { en: "Ready post ideas", ar: "أفكار منشورات جاهزة" },
        description: {
          en: "Post ideas that use a photo from your own profile, with a live preview of how the post looks on Google before you publish.",
          ar: "أفكار منشورات تستخدم صورة من ملفك التجاري، مع معاينة مباشرة لشكل المنشور على Google قبل النشر.",
        },
      },
      {
        type: "new",
        title: {
          en: "Profile completeness and suggested categories",
          ar: "اكتمال الملف التجاري واقتراح الفئات",
        },
        description: {
          en: "See exactly what is missing from your Google profile, with suggested categories and the reason behind each one.",
          ar: "اعرف ما ينقص ملفك التجاري على Google بالتحديد، مع فئات مقترحة وسبب كل اقتراح.",
        },
      },
      {
        type: "improved",
        title: { en: "Performance you can read", ar: "أداء أسهل في القراءة" },
        description: {
          en: "A verdict with reasons, where customers found you, and how the words people search for compare with your profile.",
          ar: "حكم مع أسبابه، ومن أين وصل إليك العملاء، ومقارنة كلمات البحث بما يتضمّنه ملفك التجاري.",
        },
      },
      {
        type: "improved",
        title: { en: "A more helpful assistant", ar: "مساعد أكثر فائدة" },
        description: {
          en: "Suggested questions to start with, the cost of each task shown up front, and messages that fail no longer count against your monthly quota.",
          ar: "أسئلة مقترحة للبدء، وتكلفة كل مهمة معروضة مسبقًا، ولم تعد الرسائل التي يتعذّر إرسالها تُحتسب من رصيدك الشهري.",
        },
      },
      {
        type: "improved",
        title: {
          en: "A new website, Arabic first",
          ar: "موقع جديد بالعربية أولًا",
        },
        description: {
          en: "Every public page was redesigned, with Arabic as the default language and English one click away.",
          ar: "أُعيد تصميم جميع الصفحات العامة، والعربية هي اللغة الافتراضية والإنجليزية متاحة بنقرة واحدة.",
        },
      },
    ],
  },
  {
    version: "v1.3",
    title: { en: "Focus on what matters", ar: "التركيز على الأهم" },
    date: "2026-08-20",
    changes: [
      {
        type: "new",
        title: {
          en: "Profile audit for each location",
          ar: "تدقيق الملف التجاري لكل موقع",
        },
        description: {
          en: "A full audit of each Google profile with clear, ordered fixes.",
          ar: "تدقيق كامل لكل ملف تجاري على Google مع إصلاحات واضحة ومرتّبة حسب الأولوية.",
        },
      },
      {
        type: "improved",
        title: { en: "Free audit without a form", ar: "تدقيق مجاني دون نموذج" },
        description: {
          en: "The free audit now reads your profile directly from Google instead of asking you questions.",
          ar: "يقرأ التدقيق المجاني ملفك التجاري الآن من Google مباشرة بدلًا من طرح الأسئلة عليك.",
        },
      },
      {
        type: "breaking",
        title: {
          en: "Rank tracking and competitor tracking retired",
          ar: "إيقاف تتبّع الترتيب ومتابعة المنافسين",
        },
        description: {
          en: "We removed rank tracking, competitor tracking and the media gallery to focus on reviews, posts and your profile. Your logo and cover photo stay.",
          ar: "أوقفنا تتبّع الترتيب ومتابعة المنافسين ومعرض الوسائط للتركيز على المراجعات والمنشورات والملف التجاري. يبقى شعارك وصورة الغلاف كما هما.",
        },
      },
    ],
  },
  {
    version: "v1.2",
    title: { en: "Free tools", ar: "أدوات مجانية" },
    date: "2026-03-15",
    changes: [
      {
        type: "new",
        title: {
          en: "Free Google profile audit",
          ar: "تدقيق مجاني للملف التجاري على Google",
        },
        description: {
          en: "Check any venue's Google profile for free and see what to improve, no account needed.",
          ar: "افحص الملف التجاري لأي مؤسسة على Google مجانًا واعرف ما يحتاج إلى تحسين، دون الحاجة إلى حساب.",
        },
      },
      {
        type: "improved",
        title: { en: "Simpler setup", ar: "إعداد أبسط" },
        description: {
          en: "Choose your business type and connect Google in a few guided steps.",
          ar: "اختر نوع نشاطك التجاري واربط حسابك في Google بخطوات قليلة موجّهة.",
        },
      },
      {
        type: "improved",
        title: {
          en: "Posts on your local time",
          ar: "المنشورات بتوقيتك المحلي",
        },
        description: {
          en: "Post dates and times follow your venue's time zone.",
          ar: "تتبع مواعيد المنشورات المنطقة الزمنية لمؤسستك.",
        },
      },
    ],
  },
  {
    version: "v1.1",
    title: { en: "Faster replies", ar: "ردود أسرع" },
    date: "2026-02-15",
    changes: [
      {
        type: "new",
        title: {
          en: "Reply to many reviews at once",
          ar: "الرد على عدّة مراجعات دفعة واحدة",
        },
        description: {
          en: "Select all unanswered reviews and prepare their replies together.",
          ar: "حدّد كل المراجعات التي لم يُردّ عليها وجهّز ردودها معًا.",
        },
      },
      {
        type: "new",
        title: { en: "Review link and poster", ar: "رابط المراجعة والملصق" },
        description: {
          en: "Share a direct review link or print a poster with a QR code for your venue.",
          ar: "شارك رابطًا مباشرًا للمراجعة أو اطبع ملصقًا برمز QR لمؤسستك.",
        },
      },
    ],
  },
  {
    version: "v1.0",
    title: { en: "First release", ar: "الإصدار الأول" },
    date: "2026-01-23",
    changes: [
      {
        type: "new",
        title: {
          en: "Connect your Google Business Profile",
          ar: "ربط ملفك التجاري على Google",
        },
        description: {
          en: "Your locations, reviews and posts in one place.",
          ar: "مواقعك ومراجعاتك ومنشوراتك في مكان واحد.",
        },
      },
      {
        type: "new",
        title: {
          en: "AI review replies with your approval",
          ar: "ردود بالذكاء الاصطناعي بعد موافقتك",
        },
        description: {
          en: "Draft replies in your tone; nothing is posted to Google until you approve it.",
          ar: "مسودات ردود بأسلوبك، ولا يُنشر شيء على Google قبل موافقتك.",
        },
      },
      {
        type: "new",
        title: { en: "An assistant for each location", ar: "مساعد لكل موقع" },
        description: {
          en: "Ask about your reviews and performance, and let it prepare changes for you to approve.",
          ar: "اسأل عن مراجعاتك وأدائك، ودعه يجهّز التعديلات لتوافق عليها.",
        },
      },
    ],
  },
];
