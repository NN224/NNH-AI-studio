export type ReviewGeneratorLocale = "en" | "ar";
export type ReviewGeneratorTone =
  | "professional"
  | "friendly"
  | "empathetic"
  | "brief";
export type ReviewGeneratorReviewType = "positive" | "mixed" | "negative";

interface ReviewGeneratorFaq {
  question: string;
  answer: string;
}

interface ReviewGeneratorToneOption {
  value: ReviewGeneratorTone;
  label: string;
  description: string;
}

interface ReviewGeneratorUiCopy {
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
  faqs: ReviewGeneratorFaq[];
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroDescription: string;
  reviewRating: string;
  reviewTextLabel: string;
  reviewTextPlaceholder: string;
  minCharactersError: string;
  businessNameLabel: string;
  optional: string;
  businessNamePlaceholder: string;
  responseTone: string;
  generateResponses: string;
  noSignup: string;
  free: string;
  instantResults: string;
  generatedResponses: string;
  startOver: string;
  variation: string;
  copied: string;
  copyFailed: string;
  copy: string;
  ctaTitle: string;
  ctaDescription: string;
  ctaPrimary: string;
  ctaSecondary: string;
}

const REVIEW_GENERATOR_UI_COPY: Record<
  ReviewGeneratorLocale,
  ReviewGeneratorUiCopy
> = {
  en: {
    metadata: {
      title: "Free AI Google Review Response Generator | NNH AI Studio",
      description:
        "Generate professional, personalized responses to Google reviews instantly. Free tool with no signup required. Choose from multiple tones and styles.",
      keywords: [
        "google review response generator",
        "review reply generator",
        "ai review response",
        "google business review reply",
        "review response templates",
        "free review response tool",
      ],
      openGraphTitle:
        "Free AI Google Review Response Generator | NNH AI Studio",
      openGraphDescription:
        "Generate professional, personalized responses to Google reviews instantly. Free tool with no signup required.",
      twitterTitle: "Free AI Google Review Response Generator",
      twitterDescription:
        "Generate professional responses to Google reviews. Free with no signup required.",
      schemaName: "Google Review Response Generator",
      schemaDescription:
        "Free tool to generate professional, personalized responses to Google reviews. Choose from multiple tones and get 3 response variations instantly.",
    },
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        question: "How does the review response generator work?",
        answer:
          "The tool analyzes the review text for overall sentiment and generates three response variations based on the tone you choose. Results are instant and generated entirely in the browser.",
      },
      {
        question: "Is the review response generator free?",
        answer:
          "Yes. It is completely free to use, with no signup required and no limit on the number of responses you can generate.",
      },
      {
        question: "Should I respond to all Google reviews?",
        answer:
          "Yes. Responding to both positive and negative reviews helps build trust, shows customers you care, and supports your local SEO presence.",
      },
      {
        question: "How quickly should I respond to reviews?",
        answer:
          "Ideally within 24 to 48 hours. Fast responses show attentiveness and help you de-escalate negative experiences before they grow.",
      },
      {
        question: "Can I customize the generated responses?",
        answer:
          "Yes. The responses are a starting point. You should personalize them with the customer's details and the exact context before posting.",
      },
    ],
    heroBadge: "Free Tool - No Sign-up Required",
    heroTitle: "Review Response",
    heroHighlight: "Generator",
    heroDescription:
      "Generate professional, personalized responses to Google reviews instantly. Choose your tone and get 3 variations.",
    reviewRating: "Review Rating",
    reviewTextLabel: "Customer Review Text",
    reviewTextPlaceholder: "Paste the customer review here...",
    minCharactersError: "Please enter at least 10 characters.",
    businessNameLabel: "Business Name",
    optional: "optional",
    businessNamePlaceholder: "e.g., Joe's Coffee Shop",
    responseTone: "Response Tone",
    generateResponses: "Generate Responses",
    noSignup: "No sign-up required",
    free: "100% free",
    instantResults: "Instant results",
    generatedResponses: "Generated Responses",
    startOver: "Start Over",
    variation: "Variation",
    copied: "Copied!",
    copyFailed: "Copy failed",
    copy: "Copy",
    ctaTitle: "Want AI to Respond to All Your Reviews?",
    ctaDescription:
      "NNH AI Studio uses AI to craft personalized responses that match your brand voice automatically for every review.",
    ctaPrimary: "Try NNH AI Studio Free",
    ctaSecondary: "Learn More",
  },
  ar: {
    metadata: {
      title:
        "أداة مجانية لإنشاء الردود على مراجعات Google بالذكاء الاصطناعي | NNH AI Studio",
      description:
        "يمكنك إنشاء ردود احترافية ومخصّصة على مراجعات Google فورًا عبر أداة مجانية لا تتطلب الاشتراك، مع إمكانية الاختيار من بين عدة أساليب.",
      keywords: [
        "إنشاء الردود على مراجعات Google",
        "الردّ على المراجعات بالذكاء الاصطناعي",
        "الردّ على مراجعات Google",
        "أداة مجانية للردّ على المراجعات",
        "نماذج الردّ على المراجعات",
        "الردّ على مراجعات \"الملف التجاري على Google\"",
      ],
      openGraphTitle:
        "أداة مجانية لإنشاء الردود على مراجعات Google بالذكاء الاصطناعي | NNH AI Studio",
      openGraphDescription:
        "يمكنك إنشاء ردود احترافية ومخصّصة على مراجعات Google فورًا عبر أداة مجانية لا تتطلب الاشتراك.",
      twitterTitle:
        "أداة مجانية لإنشاء الردود على مراجعات Google بالذكاء الاصطناعي",
      twitterDescription:
        "يمكنك إنشاء ردود احترافية على مراجعات Google فورًا ومجانًا بدون الحاجة إلى الاشتراك.",
      schemaName: "أداة إنشاء الردود على مراجعات Google",
      schemaDescription:
        "أداة مجانية لإنشاء ردود احترافية ومخصّصة على مراجعات Google. اختَر من بين عدة أساليب للحصول على 3 خيارات للردّ فورًا.",
    },
    faqTitle: "الأسئلة الشائعة",
    faqs: [
      {
        question: "كيف تعمل أداة إنشاء الردود على المراجعات؟",
        answer:
          "تحلّل الأداة نصّ المراجعة لتحديد الانطباع العام، ثم تنشئ ثلاثة خيارات للردّ استنادًا إلى الأسلوب الذي تختاره. تظهر النتائج فورًا ويتمّ إنشاؤها بالكامل في المتصفح.",
      },
      {
        question: "هل أداة إنشاء الردود على المراجعات مجانية؟",
        answer:
          "نعم. الأداة مجانية تمامًا للاستخدام، ولا تتطلب الاشتراك، ولا يوجد حدّ لعدد الردود التي يمكنك إنشاؤها.",
      },
      {
        question: "هل يجب الردّ على جميع مراجعات Google؟",
        answer:
          "نعم. يساعد الردّ على المراجعات الإيجابية والسلبية معًا في بناء الثقة، ويُظهر اهتمامك بالعملاء، كما يعزّز ظهور مؤسستك في نتائج البحث المحلية.",
      },
      {
        question: "ما هي المدة الموصى بها للردّ على المراجعات؟",
        answer:
          "يُفضَّل الردّ خلال 24 إلى 48 ساعة. فالردّ السريع يُظهر اهتمامك بالعملاء ويساعدك على احتواء التجارب السلبية ومعالجتها مبكرًا.",
      },
      {
        question: "هل يمكنني تعديل الردود المُنشأة؟",
        answer:
          "نعم. تمثّل الردود المُنشأة نقطة انطلاق، ويُفضَّل تخصيصها بإضافة بيانات العميل وسياق الزيارة الفعلي قبل نشر الردّ.",
      },
    ],
    heroBadge: "أداة مجانية - لا يلزم الاشتراك",
    heroTitle: "إنشاء الردود على",
    heroHighlight: "المراجعات",
    heroDescription:
      "يمكنك إنشاء ردود احترافية ومخصّصة على مراجعات Google فورًا. اختَر الأسلوب المناسب واحصل على 3 خيارات للردّ.",
    reviewRating: "تقييم المراجعة",
    reviewTextLabel: "نصّ مراجعة العميل",
    reviewTextPlaceholder: "الصِق نصّ مراجعة العميل هنا...",
    minCharactersError: "يُرجى إدخال 10 أحرف على الأقل.",
    businessNameLabel: "اسم المؤسسة",
    optional: "اختياري",
    businessNamePlaceholder: "مثال: Joe's Coffee Shop",
    responseTone: "أسلوب الردّ",
    generateResponses: "إنشاء الردود",
    noSignup: "لا يلزم الاشتراك",
    free: "مجاني 100%",
    instantResults: "نتائج فورية",
    generatedResponses: "الردود المُنشأة",
    startOver: "البدء من جديد",
    variation: "الخيار",
    copied: "تمّ النسخ",
    copyFailed: "تعذّر النسخ",
    copy: "نسخ",
    ctaTitle: "هل تريد الردّ على جميع مراجعاتك بالذكاء الاصطناعي؟",
    ctaDescription:
      "يستخدم NNH AI Studio الذكاء الاصطناعي لإنشاء ردود مخصّصة لكل مراجعة، بما يتوافق تلقائيًا مع هوية مؤسستك.",
    ctaPrimary: "جرّب NNH AI Studio مجانًا",
    ctaSecondary: "مزيد من المعلومات",
  },
};

const ARABIC_KEYWORD_PHRASES: Record<
  string,
  Record<ReviewGeneratorReviewType, string>
> = {
  food: {
    positive: "إشادتك بالطعام",
    mixed: "ملاحظاتك حول الطعام",
    negative: "تجربتك مع الطعام",
  },
  service: {
    positive: "تقديرك لمستوى الخدمة",
    mixed: "ملاحظاتك حول الخدمة",
    negative: "المشكلة التي واجهتها في الخدمة",
  },
  staff: {
    positive: "إشادتك بفريق العمل",
    mixed: "ملاحظاتك حول فريق العمل",
    negative: "تجربتك مع فريق العمل",
  },
  price: {
    positive: "تقديرك للقيمة التي نقدّمها",
    mixed: "ملاحظاتك حول الأسعار",
    negative: "ملاحظاتك بخصوص الأسعار",
  },
  location: {
    positive: "إعجابك بموقعنا وسهولة الوصول إليه",
    mixed: "ملاحظاتك حول الموقع",
    negative: "الصعوبة التي واجهتها بخصوص الموقع",
  },
  wait: {
    positive: "إشادتك بسرعة الخدمة",
    mixed: "صبرك وتفهّمك أثناء الانتظار",
    negative: "فترة الانتظار التي واجهتها",
  },
  quality: {
    positive: "تقديرك لمعايير الجودة التي نلتزم بها",
    mixed: "ملاحظاتك حول الجودة",
    negative: "الملاحظات التي واجهتها بشأن الجودة",
  },
  clean: {
    positive: "ملاحظتك لاهتمامنا بالنظافة",
    mixed: "ملاحظاتك حول النظافة",
    negative: "ملاحظاتك بشأن مستوى النظافة",
  },
  ambiance: {
    positive: "استمتاعك بالأجواء",
    mixed: "ملاحظاتك حول الأجواء",
    negative: "ملاحظاتك بشأن الأجواء",
  },
  delivery: {
    positive: "رضاك عن خدمة التوصيل",
    mixed: "ملاحظاتك حول خدمة التوصيل",
    negative: "المشكلة التي واجهتها في خدمة التوصيل",
  },
  experience: {
    positive: "مشاركتك لتجربتك الرائعة معنا",
    mixed: "تخصيص وقتك لمشاركتنا ملاحظاتك",
    negative: "مشاركتنا تفاصيل تجربتك",
  },
};

export function getReviewGeneratorUiCopy(
  locale: ReviewGeneratorLocale,
): ReviewGeneratorUiCopy {
  return REVIEW_GENERATOR_UI_COPY[locale];
}

export function getReviewGeneratorToneOptions(
  locale: ReviewGeneratorLocale,
): ReviewGeneratorToneOption[] {
  if (locale === "ar") {
    return [
      { value: "professional", label: "احترافي", description: "رسمي ومتقن" },
      { value: "friendly", label: "ودّي", description: "لطيف وقريب" },
      { value: "empathetic", label: "متعاطف", description: "متفهّم ومهتمّ" },
      { value: "brief", label: "موجز", description: "قصير ومباشر" },
    ];
  }

  return [
    {
      value: "professional",
      label: "Professional",
      description: "Formal & polished",
    },
    { value: "friendly", label: "Friendly", description: "Warm & casual" },
    {
      value: "empathetic",
      label: "Empathetic",
      description: "Understanding & caring",
    },
    { value: "brief", label: "Brief", description: "Short & concise" },
  ];
}

export function getReviewGeneratorStarLabel(
  count: number,
  locale: ReviewGeneratorLocale,
): string {
  if (locale === "ar") {
    return count === 1 ? "نجمة" : "نجوم";
  }

  return count === 1 ? "star" : "stars";
}

export function getArabicKeywordPhrase(
  keywords: string[],
  type: ReviewGeneratorReviewType,
): string {
  return keywords
    .slice(0, 2)
    .map(
      (keyword) =>
        ARABIC_KEYWORD_PHRASES[keyword]?.[type] ??
        ARABIC_KEYWORD_PHRASES.experience[type],
    )
    .join(" و");
}

export function generateArabicReviewResponses(input: {
  tone: ReviewGeneratorTone;
  reviewType: ReviewGeneratorReviewType;
  keywordPhrase: string;
  businessName: string;
}): string[] {
  const { tone, reviewType, keywordPhrase, businessName } = input;
  const biz = businessName.trim() || "مؤسستنا";

  if (reviewType === "positive") {
    if (tone === "brief") {
      return [
        `شكرًا جزيلًا على تقييمك ومراجعتك الكريمة! يسعدنا كثيرًا ${keywordPhrase}، ونتطلّع لاستقبالك مجدّدًا في ${biz}.`,
        `نقدّر ملاحظاتك الإيجابية كثيرًا! يسعدنا ${keywordPhrase}، ونتطلّع إلى الترحيب بك مجدّدًا في ${biz}.`,
        `شكرًا لاختيارك ${biz} ولمراجعتك الكريمة! يسعدنا أنّ تجربتك كانت مميزة، وننتظر زيارتك القادمة بكلّ سرور.`,
      ];
    }

    if (tone === "friendly") {
      return [
        `شكرًا جزيلًا لك على هذه المراجعة الرائعة! أسعدنا جدًا ${keywordPhrase}. يحرص فريقنا دائمًا على تقديم تجربة استثنائية لضيوفنا، ونتطلّع إلى الترحيب بك مجدّدًا في ${biz} قريبًا.`,
        `أسعدتنا كلماتك الطيبة كثيرًا! شكرًا لك على ${keywordPhrase}، فهذا يعني الكثير لجميع أفراد فريقنا. سعداء باختيارك ${biz} وقضاء وقت ممتع معنا، ونتطلّع لزيارتك القادمة.`,
        `شكرًا لك على مراجعتك الجميلة ودعمك الدائم! يسعدنا كثيرًا ${keywordPhrase}. وجودك معنا في ${biz} كان محلّ تقدير كبير، ونتطلّع لرؤيتك مجدّدًا في أقرب وقت.`,
      ];
    }

    if (tone === "empathetic") {
      return [
        `نتقدّم إليك بخالص الشكر على تخصيص وقتك لمشاركة هذه المراجعة القيّمة. نحن ممتنون حقًا لـ ${keywordPhrase}. يعني لنا الكثير أن نرى أثر جهودنا في تجربتك معنا، ونتطلّع إلى الترحيب بك مجدّدًا في ${biz}.`,
        `كلماتك الكريمة تعني الكثير لفريقنا. شكرًا لك على ${keywordPhrase}. ندرك تمامًا أهمية كلّ زيارة لضيوفنا، ويشرّفنا أنّ ${biz} تركت لديك هذا الانطباع الإيجابي. نأمل أن نراك قريبًا لنسعد بزيارتك من جديد.`,
        `نشكرك بصدق على مراجعتك الدافئة ومشاعرك الكريمة. معرفة ${keywordPhrase} تذكّرنا دائمًا بغايتنا في العناية بكلّ ضيف في ${biz}. ممتنون لثقتك بنا، ونتطلّع لاستقبالك مجدّدًا بكلّ محبة.`,
      ];
    }

    return [
      `شكرًا لك على مراجعتك الكريمة وتقييمك الإيجابي. نثمّن عاليًا ${keywordPhrase}. نلتزم في ${biz} بتقديم تجربة متميزة لجميع ضيوفنا، ونتطلّع إلى خدمتك مجدّدًا في المستقبل القريب.`,
      `نتقدّم بجزيل الشكر على ملاحظاتك القيّمة. شكرًا لتقديرك ${keywordPhrase}. يمثّل رضاك غايتنا الأساسية في ${biz}، ويسعدنا أنّنا كنّا عند حسن ظنّك. نرحّب بزيارتك القادمة في أيّ وقت.`,
      `شكرًا لاختيارك ${biz} ولمشاركتك تجربتك معنا. يسعدنا ${keywordPhrase}. يحرص فريقنا دائمًا على تحقيق أعلى معايير الجودة، ومراجعتك تؤكّد هذا الالتزام. نتطلّع إلى الترحيب بك مجدّدًا قريبًا.`,
    ];
  }

  if (reviewType === "mixed") {
    if (tone === "brief") {
      return [
        `شكرًا لك على مشاركتنا رأيك. نقدّر ${keywordPhrase}، ونحرص دائمًا على التطوير المستمر لنجعل زيارتك القادمة إلى ${biz} تجربة أفضل.`,
        `شكرًا لك على وقتك وملاحظاتك الصريحة. نثمّن ${keywordPhrase} ونأخذ جميع الملاحظات بعين الاعتبار. نأمل أن تمنحنا فرصة أخرى لنقدّم لك تجربة تفوق توقعاتك في ${biz}.`,
        `نقدّر مراجعتك المتوازنة ومشاركتك لملاحظاتك. شكرًا لك على ${keywordPhrase}. نحن ملتزمون بتحسين خدماتنا ونتطلّع إلى الترحيب بك مجدّدًا في ${biz}.`,
      ];
    }

    if (tone === "friendly") {
      return [
        `شكرًا لك على مشاركتنا رأيك الصريح! نقدّر عاليًا ${keywordPhrase}. يسعدنا أنّ بعض الجوانب نالت استحسانك، ونأخذ ملاحظاتك الأخرى بكلّ اهتمام. نتطلّع لمنحنا فرصة ثانية لنقدّم لك تجربة أفضل في ${biz}.`,
        `شكرًا جزيلًا على تخصيص وقتك لكتابة هذه المراجعة! سرّنا معرفة النقاط الإيجابية ونثمّن حقًا ${keywordPhrase}. بدأنا بالفعل في متابعة الجوانب التي أشرت إليها، ونتمنّى أن نراك مجدّدًا في ${biz} قريبًا.`,
        `ملاحظاتك لها قيمة كبيرة لدينا! شكرًا لك على ${keywordPhrase}. كلّ مراجعة تسهم في تطوير خدماتنا في ${biz}، ونأمل أن نرحّب بك مجدّدًا لنلمس معًا التحسينات المستمرة.`,
      ];
    }

    if (tone === "empathetic") {
      return [
        `نشكرك على مشاركتنا هذه الملاحظات الصريحة والمتوازنة. نقدّر بصدق ${keywordPhrase}، ونتفهّم تمامًا أنّ هناك جوانب تحتاج إلى عناية وتحسين. تجربتك تعني لنا الكثير في ${biz}، ونأمل أن تمنحنا فرصة لنقدّم لك زيارة أفضل في المرة القادمة.`,
        `نتقدّم لك بخالص الشكر على هذه المراجعة القيّمة. شكرًا لك على ${keywordPhrase}. ندرك أنّ بعض التفاصيل لم تكن بالمستوى الذي كنت تتوقعه، ونأخذ هذا الأمر بمنتهى الجدية في ${biz} سعيًا لتقديم الأفضل دائمًا.`,
        `ملاحظاتك ذات أهمية بالغة بالنسبة لنا. نحن ممتنون لـ ${keywordPhrase}، ونعترف بوجود نقاط تستدعي التدارك. تجربة كلّ ضيف في ${biz} تمثّل أولوية لدينا، ونلتزم بمعالجة ما أشرت إليه لننال رضاك التام في زيارتك القادمة.`,
      ];
    }

    return [
      `شكرًا لك على ملاحظاتك المفصّلة. نقدّر ${keywordPhrase} ونثمّن تقييمك الموضوعي. نلتزم في ${biz} بمبدأ التحسين المستمر، وقد سجّلنا ملاحظاتك للعمل على تطوير تلك الجوانب. يسعدنا أن تتاح لنا الفرصة لخدمتك مجدّدًا.`,
      `نشكرك على مشاركة تجربتك مع ${biz}. شكرًا لك على ${keywordPhrase}. نولي كلّ ملاحظة عناية خاصة ونستفيد منها في تحسين مستوى خدماتنا. ندعوك لزيارتنا مجدّدًا لتلمس التطويرات التي نعمل عليها.`,
      `شكرًا لك على هذه المراجعة. يسرّنا اطّلاعنا على الجوانب الإيجابية ونأخذ ملاحظاتك بخصوص ${keywordPhrase} بكلّ اهتمام. نسعى في ${biz} إلى التميّز في كافة التفاصيل، ونتطلّع لتقديم تجربة أفضل خلال زيارتك القادمة.`,
    ];
  }

  if (tone === "brief") {
    return [
      `نعتذر لك عن ${keywordPhrase}. هذا لا يعكس المعايير المتبعة في ${biz}. يُرجى التواصل معنا مباشرةً لنتمكّن من معالجة الأمر والاطمئنان على رضاك.`,
      `شكرًا لك على إبلاغنا بملاحظاتك. نتقدّم باعتذارنا الصادق عن ${keywordPhrase}. نودّ أن تتاح لنا فرصة لمعالجة هذا الموقف، ويُرجى التواصل مع إدارة ${biz} مباشرةً.`,
      `نعتذر عن التجربة التي مررت بها. نأخذ ملاحظاتك حول ${keywordPhrase} بمنتهى الجدية. يُرجى التواصل معنا مباشرةً لنستمع إليك ونعالج الأمر بما يرضيك.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `نأسف كثيرًا لما حدث بخصوص ${keywordPhrase}. هذه بالتأكيد ليست التجربة التي نرجوها لضيوفنا في ${biz}. يهمّنا جدًا تصحيح الموقف واستعادة ثقتك، لذا نرجو منك التواصل معنا مباشرةً لمتابعة الأمر شخصيًا.`,
      `نعتذر بصدق عن هذا الموقف، ونشكرك على تنبيهنا بشأن ${keywordPhrase}. ملاحظاتك تساعدنا على تحسين خدماتنا ونتعامل معها بكلّ اهتمام داخل ${biz}. نأمل أن تمنحنا فرصة أخرى لتقديم التجربة التي تستحقها، ويُسعدنا تواصلك المباشر معنا.`,
      `شكرًا لصراحتك في مشاركة ما حدث. نعتذر لك بصدق عن ${keywordPhrase}، فهذا لا يمثّل ما نحرص عليه في ${biz}. رضا ضيوفنا يهمّنا دائمًا، ونرجو ألا تتردّد في التواصل معنا مباشرةً لمعالجة الموضوع.`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `نعتذر إليك بصدق وأسف عميق عن ${keywordPhrase}. نتفهّم تمامًا مدى الإزعاج وخيبة الأمل التي قد تسبّبها هذه التجربة، ونؤكّد أنّ ما حدث لا يمثّل المعايير التي نلتزم بها في ${biz}. نتحمّل كامل المسؤولية ونودّ بصدق فرصة لتصحيح الأمر. يُرجى التواصل معنا مباشرةً لنستمع إلى ملاحظاتك ونعالجها شخصيًا.`,
      `شكرًا لمشاركتنا تجربتك، ونقدّم خالص اعتذارنا عن ${keywordPhrase}. ندرك تمامًا قيمة وقتك وثقتك بنا، ويؤسفنا جدًا أنّنا لم نكن عند مستوى تطلّعاتك. يستحق كلّ ضيف في ${biz} تجربة متميزة، ونرجو أن تتيح لنا فرصة استعادة ثقتك عبر التواصل معنا في أيّ وقت يناسبك.`,
      `ملاحظاتك موضع قلق واهتمام بالغين من قِبلنا، ونعتذر بصدق عن ${keywordPhrase}. ندرك مدى خيبة الأمل التي مررت بها، ونعترف بتقصيرنا في الوصول إلى المستوى المنشود في ${biz}. نلتزم بالاستفادة من هذه التجربة وتصحيحها، ونرجو تواصلك المباشر معنا للعمل على حلّ الأمر.`,
    ];
  }

  return [
    `شكرًا لإحاطتنا علمًا بهذه المسألة. نتقدّم باعتذارنا الصادق عن ${keywordPhrase}. نلتزم في ${biz} بمعايير خدمة عالية، وما حدث لم يكن بمستوى تلك المعايير. نقدّر إتاحة الفرصة لمناقشة هذا الأمر ومعالجة ملاحظاتك، ويُرجى التواصل معنا مباشرةً في أقرب وقت يناسبك.`,
    `يؤسفنا ما ورد بشأن ${keywordPhrase}، ويُرجى قبول اعتذارنا الصادق. رضا العملاء هو أولويتنا القصوى في ${biz}، ونأخذ ملاحظاتك بمنتهى الجدية والاهتمام. قمنا بمتابعة الأمر داخليًا ونودّ تصحيح هذا الموقف، لذا نأمل التواصل معنا مباشرةً.`,
    `ملاحظاتك ذات أهمية كبيرة بالنسبة لنا، ونعتذر عن ${keywordPhrase}. هذه التجربة لا تعكس مستوى الخدمة الذي نحرص على تقديمه في ${biz}. نحن بصدد مراجعة إجراءاتنا لتفادي تكرار مثل هذا الموقف، ونأمل التواصل معنا مباشرةً لمتابعة ملاحظاتك والاهتمام بها شخصيًا.`,
  ];
}
