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
      title: "مولّد ردود مراجعات Google بالذكاء الاصطناعي | NNH AI Studio",
      description:
        "أنشئ ردودًا احترافية ومخصصة على مراجعات Google فورًا. أداة مجانية بدون تسجيل، مع عدة نبرات وثلاثة اقتراحات جاهزة.",
      keywords: [
        "مولد ردود مراجعات جوجل",
        "الرد على المراجعات بالذكاء الاصطناعي",
        "ردود Google reviews",
        "أداة ردود مجانية للمراجعات",
        "قوالب ردود المراجعات",
      ],
      openGraphTitle:
        "مولّد ردود مراجعات Google بالذكاء الاصطناعي | NNH AI Studio",
      openGraphDescription:
        "أنشئ ردودًا احترافية ومخصصة على مراجعات Google فورًا باستخدام أداة مجانية بدون تسجيل.",
      twitterTitle: "مولّد ردود مراجعات Google",
      twitterDescription:
        "ردود احترافية على مراجعات Google مجانًا وبدون تسجيل.",
      schemaName: "مولّد ردود مراجعات Google",
      schemaDescription:
        "أداة مجانية لإنشاء ردود احترافية ومخصصة على مراجعات Google مع عدة نبرات وثلاثة اقتراحات فورية.",
    },
    faqTitle: "الأسئلة الشائعة",
    faqs: [
      {
        question: "كيف يعمل مولّد الرد على المراجعات؟",
        answer:
          "تقوم الأداة بتحليل المراجعة من حيث النبرة العامة ثم تنشئ ثلاثة ردود مختلفة بحسب النبرة التي تختارها. النتيجة فورية وتعمل مباشرة داخل المتصفح.",
      },
      {
        question: "هل الأداة مجانية؟",
        answer:
          "نعم، الأداة مجانية بالكامل وبدون تسجيل، ويمكنك إنشاء عدد غير محدود من الردود.",
      },
      {
        question: "هل يجب الرد على كل مراجعات Google؟",
        answer:
          "نعم. الرد على المراجعات الإيجابية والسلبية يساعد في بناء الثقة ويُظهر اهتمامك بالعملاء ويدعم حضورك في السيو المحلي.",
      },
      {
        question: "ما أفضل وقت للرد على المراجعات؟",
        answer:
          "يفضل خلال 24 إلى 48 ساعة. الرد السريع يعكس احترافية النشاط ويساعد على احتواء التجارب السلبية بسرعة.",
      },
      {
        question: "هل أستطيع تعديل الردود المقترحة؟",
        answer:
          "نعم. الردود المقترحة هي نقطة بداية، ومن الأفضل تخصيصها بتفاصيل التجربة واسم العميل قبل النشر.",
      },
    ],
    heroBadge: "أداة مجانية - بدون تسجيل",
    heroTitle: "مولّد",
    heroHighlight: "ردود المراجعات",
    heroDescription:
      "أنشئ ردودًا احترافية ومخصصة على مراجعات Google فورًا. اختر النبرة المناسبة واحصل على 3 اقتراحات جاهزة.",
    reviewRating: "تقييم المراجعة",
    reviewTextLabel: "نص المراجعة",
    reviewTextPlaceholder: "الصق نص مراجعة العميل هنا...",
    minCharactersError: "يرجى إدخال 10 أحرف على الأقل.",
    businessNameLabel: "اسم النشاط",
    optional: "اختياري",
    businessNamePlaceholder: "مثال: Joe's Coffee Shop",
    responseTone: "نبرة الرد",
    generateResponses: "إنشاء الردود",
    noSignup: "بدون تسجيل",
    free: "مجاني 100%",
    instantResults: "نتائج فورية",
    generatedResponses: "الردود المقترحة",
    startOver: "البدء من جديد",
    variation: "اقتراح",
    copied: "تم النسخ",
    copyFailed: "فشل النسخ",
    copy: "نسخ",
    ctaTitle: "هل تريد أتمتة الرد على كل مراجعاتك؟",
    ctaDescription:
      "يستخدم NNH AI Studio الذكاء الاصطناعي لصياغة ردود مخصصة تطابق نبرة علامتك التجارية تلقائيًا لكل مراجعة.",
    ctaPrimary: "جرّب NNH AI Studio مجانًا",
    ctaSecondary: "اعرف المزيد",
  },
};

const ARABIC_KEYWORD_PHRASES: Record<
  string,
  Record<ReviewGeneratorReviewType, string>
> = {
  food: {
    positive: "كلماتك الجميلة عن الأكل",
    mixed: "ملاحظاتك حول الأكل",
    negative: "تجربتك مع الأكل",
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
    positive: "تقديرك للقيمة التي نقدمها",
    mixed: "رأيك في الأسعار",
    negative: "ملاحظاتك حول الأسعار",
  },
  location: {
    positive: "إعجابك بسهولة الوصول إلى الموقع",
    mixed: "تعليقك على الموقع",
    negative: "الانزعاج الذي واجهته بخصوص الموقع",
  },
  wait: {
    positive: "رضاك عن سرعة الخدمة",
    mixed: "صبرك أثناء الانتظار",
    negative: "فترة الانتظار التي واجهتها",
  },
  quality: {
    positive: "تقديرك لجودة ما نقدمه",
    mixed: "ملاحظاتك حول الجودة",
    negative: "المشكلة التي واجهتها في الجودة",
  },
  clean: {
    positive: "ملاحظتك لاهتمامنا بالنظافة",
    mixed: "ملاحظاتك حول النظافة",
    negative: "ملاحظاتك المتعلقة بالنظافة",
  },
  ambiance: {
    positive: "استمتاعك بالأجواء",
    mixed: "رأيك في الأجواء",
    negative: "تجربتك مع الأجواء",
  },
  delivery: {
    positive: "رضاك عن تجربة التوصيل",
    mixed: "ملاحظاتك حول التوصيل",
    negative: "المشكلة التي واجهتها في التوصيل",
  },
  experience: {
    positive: "مشاركتك لهذه التجربة الجميلة",
    mixed: "مشاركتك لملاحظاتك معنا",
    negative: "مشاركتك لتجربتك معنا",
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
      { value: "professional", label: "احترافي", description: "رسمي وواضح" },
      { value: "friendly", label: "ودود", description: "دافئ وقريب" },
      { value: "empathetic", label: "متعاطف", description: "متفهم وإنساني" },
      { value: "brief", label: "مختصر", description: "قصير ومباشر" },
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
  const biz = businessName.trim() || "نشاطنا التجاري";

  if (reviewType === "positive") {
    if (tone === "brief") {
      return [
        `شكرًا جزيلًا على مراجعتك الرائعة. يسعدنا جدًا ${keywordPhrase}. نتطلع لاستقبالك مجددًا في ${biz}.`,
        `نقدّر كلماتك الجميلة جدًا. سعدنا بمعرفة ${keywordPhrase} ونتمنى رؤيتك مرة أخرى في ${biz}.`,
        `شكرًا لوقتك ولمراجعتك المميزة. يسعدنا أنك استمتعت بتجربتك في ${biz} ونتطلع لخدمتك مجددًا.`,
      ];
    }

    if (tone === "friendly") {
      return [
        `شكرًا من القلب على هذه المراجعة الجميلة. أسعدنا جدًا ${keywordPhrase}، وفريق ${biz} يتطلع لاستقبالك مرة أخرى قريبًا.`,
        `مراجعتك صنعت يومنا فعلًا. شكرًا لأنك شاركتنا ${keywordPhrase}، ونتمنى أن نراك قريبًا في ${biz}.`,
        `يسعدنا جدًا سماع هذا الكلام اللطيف. شكرًا لك على دعمك وثقتك في ${biz}، ونتطلع لزيارتك القادمة بكل سرور.`,
      ];
    }

    if (tone === "empathetic") {
      return [
        `نشكر لك وقتك وكلماتك الطيبة. يعني لنا الكثير ${keywordPhrase}، ويسعدنا أن تجربتك في ${biz} كانت بهذا الشكل الإيجابي.`,
        `ملاحظاتك الكريمة تلامسنا فعلًا. شكرًا لك على ${keywordPhrase}، ونتطلع إلى الترحيب بك مجددًا في ${biz}.`,
        `نحن ممتنون جدًا لمراجعتك. سماع ${keywordPhrase} يذكرنا بسبب حرصنا اليومي على تقديم تجربة مميزة في ${biz}.`,
      ];
    }

    return [
      `شكرًا لك على مراجعتك الممتازة. نحن نثمّن جدًا ${keywordPhrase}. في ${biz} نحرص دائمًا على تقديم تجربة مميزة، ونتطلع لخدمتك مرة أخرى قريبًا.`,
      `نقدّر كثيرًا تقييمك الإيجابي. شكرًا لك على ${keywordPhrase}. رضاك أولوية لنا في ${biz}، ويسعدنا أننا كنا عند حسن ظنك.`,
      `شكرًا لاختيارك ${biz} ولمشاركة تجربتك. يسعدنا سماع ${keywordPhrase}، ونتطلع إلى زيارتك القادمة.`,
    ];
  }

  if (reviewType === "mixed") {
    if (tone === "brief") {
      return [
        `شكرًا على ملاحظاتك. نثمّن ${keywordPhrase} ونعمل دائمًا على تحسين التجربة في ${biz}.`,
        `نقدّر مشاركتك لرأيك. شكرًا لك على ${keywordPhrase}، ونتمنى أن نقدم لك تجربة أفضل في زيارتك القادمة إلى ${biz}.`,
        `شكرًا لمراجعتك الصادقة. ملاحظاتك مهمة لنا وتساعدنا على تطوير ${biz}.`,
      ];
    }

    if (tone === "friendly") {
      return [
        `شكرًا على مشاركتنا رأيك بكل وضوح. سعدنا بسماع ${keywordPhrase}، وفي الوقت نفسه نأخذ ملاحظاتك بجدية حتى نجعل تجربتك القادمة في ${biz} أفضل بكثير.`,
        `نقدّر جدًا وقتك ومراجعتك. يسعدنا ${keywordPhrase}، ونعمل فعلًا على تحسين الجوانب التي تحتاج تطويرًا في ${biz}.`,
        `شكرًا على صراحتك. كل مراجعة تساعدنا على التقدم، ويسعدنا سماع ${keywordPhrase} مع التزامنا برفع مستوى التجربة في ${biz}.`,
      ];
    }

    if (tone === "empathetic") {
      return [
        `نشكر لك مراجعتك المتوازنة. نثمّن ${keywordPhrase} ونتفهم في الوقت نفسه أن هناك نقاطًا تستحق التحسين، وهذا أمر نأخذه بجدية في ${biz}.`,
        `شكرًا لمشاركتنا ملاحظاتك بهذه الصراحة. يسعدنا ${keywordPhrase}، وندرك تمامًا أهمية الجوانب التي لم تكن بالمستوى المطلوب.`,
        `مراجعتك مهمة جدًا لنا. نحن ممتنون لـ ${keywordPhrase}، كما نثمّن الملاحظات التي تساعدنا على تقديم تجربة أفضل في ${biz}.`,
      ];
    }

    return [
      `شكرًا لك على ملاحظاتك التفصيلية. نثمّن ${keywordPhrase} ونقدّر تقييمك الصادق. في ${biz} نلتزم بالتحسين المستمر ونعمل على معالجة النقاط التي ذكرتها.`,
      `نقدّر مشاركتك لتجربتك مع ${biz}. شكرًا لك على ${keywordPhrase}. سنستفيد من ملاحظاتك لتحسين الأداء وتقديم تجربة أقوى في الزيارة القادمة.`,
      `شكرًا لمراجعتك. يسعدنا سماع ${keywordPhrase}، كما نأخذ ملاحظاتك الأخرى بجدية ونعمل على تطويرها داخل ${biz}.`,
    ];
  }

  if (tone === "brief") {
    return [
      `نعتذر جدًا عن ${keywordPhrase}. هذا لا يعكس المستوى الذي نطمح إليه في ${biz}. نأمل التواصل معنا مباشرة لمعالجة الأمر.`,
      `شكرًا لإبلاغنا بما حدث. نعتذر بصدق عن ${keywordPhrase} ونتمنى أن تمنحنا فرصة لتصحيح التجربة.`,
      `نأسف لتجربتك، وملاحظاتك حول ${keywordPhrase} مهمة جدًا لنا. يرجى التواصل معنا مباشرة حتى نعالج الموضوع بالشكل الصحيح.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `نحن آسفون جدًا لسماع ذلك. ما ذكرته بخصوص ${keywordPhrase} لا يمثل التجربة التي نريد تقديمها في ${biz}. نأمل أن تمنحنا فرصة لتعويضك.`,
      `شكرًا لصراحتك معنا، ونعتذر فعلًا عن ${keywordPhrase}. نأخذ هذه الملاحظات بجدية كبيرة في ${biz} ونتمنى التواصل معك مباشرة.`,
      `نقدّر جدًا أنك أخبرتنا بما حدث، ونأسف عن ${keywordPhrase}. يهمنا استعادة ثقتك وتصحيح هذه التجربة قدر الإمكان.`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `نحن نعتذر لك بصدق عن ${keywordPhrase}. ندرك تمامًا مدى الإحباط الذي قد تسببه هذه التجربة، وما حدث لا يعكس المعايير التي نلتزم بها في ${biz}.`,
      `شكرًا لمشاركتنا تجربتك، ونأسف بشدة على ${keywordPhrase}. وقتك وثقتك أمران مهمان جدًا بالنسبة لنا، ونأمل أن نتمكن من معالجة الأمر معك مباشرة.`,
      `ملاحظاتك تقلقنا فعلًا، ونعتذر بصدق عن ${keywordPhrase}. في ${biz} نحرص على تقديم تجربة ممتازة، ومن الواضح أننا لم ننجح هذه المرة كما يجب.`,
    ];
  }

  return [
    `شكرًا لتنبيهنا إلى هذه المشكلة. نعتذر بصدق عن ${keywordPhrase}. في ${biz} نضع رضا العملاء في مقدمة أولوياتنا، ونأمل إتاحة الفرصة لمعالجة الأمر مباشرة.`,
    `يؤسفنا معرفة ما حدث بخصوص ${keywordPhrase}. يرجى قبول اعتذارنا الصادق. نأخذ هذه الملاحظات بمنتهى الجدية داخل ${biz}.`,
    `ملاحظاتك مهمة بالنسبة لنا، ونعتذر عن ${keywordPhrase}. هذه التجربة لا تمثل المستوى الذي نسعى لتقديمه في ${biz}، وسنعمل على منع تكرارها.`,
  ];
}
