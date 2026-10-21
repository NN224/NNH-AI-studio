export interface AlternativeFeature {
  name: string;
  description: string;
}

export interface AlternativeData {
  tool: string;
  toolUrl: string;
  metaTitle: string;
  metaDescription: string;
  heroTitle: string;
  heroSubtitle: string;
  whySwitch: string[];
  topFeatures: AlternativeFeature[];
  pricingComparison: string;
  ctaText: string;
}

export const alternatives: Record<string, AlternativeData> = {
  "localo-alternative": {
    tool: "Localo",
    toolUrl: "https://localo.com",
    metaTitle:
      "Best Localo Alternative in 2026 — NNH AI Studio | Bilingual GBP Management",
    metaDescription:
      "Looking for a Localo alternative? NNH AI Studio offers bilingual Arabic & English AI review responses, Google post scheduling, and GBP management starting at $19/mo.",
    heroTitle: "The Best Localo Alternative for UAE Venue Owners",
    heroSubtitle:
      "Manage your Google Business Profile with bilingual AI review responses in Arabic and English, post scheduling for events and offers, and profile updates. All starting at $19/month with a free tier available.",
    whySwitch: [
      "If you run a restaurant, cafe, lounge, salon, or shop and need focused Google Business Profile management rather than keyword tracking tools, NNH AI Studio is purpose-built for venue owners.",
      "The main difference is NNH AI Studio's bilingual AI review response system. It generates personalized review replies in Arabic and English that you review and approve before publishing, with automatic replies available for 4-5 star reviews on the Pro plan.",
      "NNH AI Studio provides straightforward pricing: a Free plan for 1 location with 15 AI replies per month, and a Pro plan at $19/month for the first location and $12/month for each additional location.",
    ],
    topFeatures: [
      {
        name: "Bilingual AI Review Responses",
        description:
          "Generate personalized review replies in Arabic and English with owner approval workflows and auto-reply on Pro.",
      },
      {
        name: "Google Business Profile Sync",
        description:
          "Edit business hours, profile details, and photos directly from your dashboard and save them to Google.",
      },
      {
        name: "Google Posts & Offers",
        description:
          "Schedule posts with events, offers, and updates to keep your Google listing engaging.",
      },
      {
        name: "Profile Audit",
        description:
          "Audit your Google profile to identify missing details, hours discrepancies, and improvement areas.",
      },
      {
        name: "Performance Insights",
        description:
          "View search keywords, customer actions, and profile views directly from Google Business Profile data.",
      },
      {
        name: "Affordable Location Scaling",
        description:
          "Start free with 1 location, or upgrade to Pro for $19/month and add extra locations for $12/month each.",
      },
    ],
    pricingComparison:
      "NNH AI Studio offers a Free tier (1 location, 15 AI replies/month) and Pro at $19/month ($12/month each additional location). Localo starts at $29/month.",
    ctaText: "Switch from Localo to NNH AI Studio",
  },

  "brightlocal-alternative": {
    tool: "BrightLocal",
    toolUrl: "https://www.brightlocal.com",
    metaTitle:
      "Best BrightLocal Alternative in 2026 — NNH AI Studio | Bilingual GBP Management",
    metaDescription:
      "Looking for a BrightLocal alternative? NNH AI Studio offers bilingual Arabic & English AI review responses, Google profile management, and post scheduling from $19/mo.",
    heroTitle: "The Best BrightLocal Alternative for Venue Owners",
    heroSubtitle:
      "Get bilingual Arabic and English AI review responses, Google post scheduling, and profile sync — tailored for UAE venue owners starting at $19/month.",
    whySwitch: [
      "BrightLocal is an established multi-platform local SEO suite with citation management and agency reporting. If you run a venue and find complex citation tools unnecessary, NNH AI Studio offers a focused, direct approach for Google Business Profile.",
      "NNH AI Studio provides AI-assisted review replies in Arabic and English that you approve before posting, plus auto-reply for 4-5 star reviews on Pro. BrightLocal does not offer AI-generated review responses.",
      "Pricing is accessible: start free with 1 location and 15 AI replies a month, or choose Pro at $19/month for your first location and $12/month for additional locations.",
    ],
    topFeatures: [
      {
        name: "Bilingual AI Review Responses",
        description:
          "Arabic and English AI replies tailored to your brand voice, with owner approval workflows and auto-reply on Pro.",
      },
      {
        name: "Google Profile & Hours Sync",
        description:
          "Update your business hours, holiday schedules, photos, and attributes directly to Google.",
      },
      {
        name: "Events & Offers Posts",
        description:
          "Create and schedule Google Posts for upcoming events, promotions, and specials.",
      },
      {
        name: "Built-In Profile Audit",
        description:
          "Identify gaps and missing attributes on your Google Business Profile to keep it complete.",
      },
      {
        name: "Search Keywords & Insights",
        description:
          "Understand how customers discover your venue on Google Search and Maps.",
      },
      {
        name: "Simple, Predictable Pricing",
        description:
          "Free tier available. Pro is $19/month for the first location and $12/month for each additional location.",
      },
    ],
    pricingComparison:
      "NNH AI Studio offers a Free tier (1 location, 15 AI replies/month) and Pro at $19/month ($12/month each additional location). BrightLocal starts at $39/month (billed annually) for Track, with Manage at $49/month and Grow at $59/month.",
    ctaText: "Switch from BrightLocal to NNH AI Studio",
  },

  "birdeye-alternative": {
    tool: "Birdeye",
    toolUrl: "https://birdeye.com",
    metaTitle:
      "Best Birdeye Alternative in 2026 — NNH AI Studio | Affordable GBP Management",
    metaDescription:
      "Looking for an affordable Birdeye alternative? NNH AI Studio delivers bilingual Arabic & English AI review responses and GBP management from $19/mo — not $299/mo.",
    heroTitle: "The Best Birdeye Alternative for UAE Venue Owners",
    heroSubtitle:
      "Focused Google Business Profile management and bilingual AI review replies starting at $19/month — without enterprise contracts or complex CX features.",
    whySwitch: [
      "Birdeye is an enterprise customer experience platform covering messaging, webchat, surveys, and multi-platform reviews. For venue owners who primarily need Google Business Profile management, it often means paying for tools they don't use.",
      "NNH AI Studio focuses specifically on Google Business Profile with bilingual AI review responses in Arabic and English, post scheduling for events and offers, and direct profile sync.",
      "The price difference is substantial: NNH AI Studio offers a Free tier and Pro at $19/month ($12/month each additional location), compared to Birdeye's custom pricing that typically starts around $299+/month per location.",
    ],
    topFeatures: [
      {
        name: "Transparent $19/mo Pricing",
        description:
          "Start free, or choose Pro at $19/month for your first location and $12/month for each additional location — no annual contracts.",
      },
      {
        name: "Arabic & English AI Replies",
        description:
          "Craft natural review responses in Arabic and English with owner approval or auto-reply for 4-5 stars on Pro.",
      },
      {
        name: "Google Business Profile Sync",
        description:
          "Directly edit hours, photos, and profile details and save changes to Google.",
      },
      {
        name: "Events & Offers Posts",
        description:
          "Keep your Google profile active with scheduled event updates and special offers.",
      },
      {
        name: "Profile Audit",
        description:
          "Quickly review your Google listing for completeness, missing hours, and optimization areas.",
      },
      {
        name: "Google Performance Insights",
        description:
          "Track views, search queries, calls, and direction requests from Google data.",
      },
    ],
    pricingComparison:
      "NNH AI Studio offers a Free tier (1 location, 15 AI replies/month) and Pro at $19/month ($12/month each additional location). Birdeye uses custom enterprise pricing starting around $299+/month per location with annual contract requirements.",
    ctaText: "Switch from Birdeye to NNH AI Studio",
  },
};

export const alternativesAr: Record<string, AlternativeData> = {
  "localo-alternative": {
    tool: "Localo",
    toolUrl: "https://localo.com",
    metaTitle:
      "أفضل بديل لـ Localo في عام 2026 — NNH AI Studio | إدارة الملف التجاري بلغتَين",
    metaDescription:
      "هل تبحث عن بديل لـ Localo؟ يوفّر NNH AI Studio ردودًا بالذكاء الاصطناعي على المراجعات بالعربية والإنجليزية وجدولة لمشاركات Google وإدارة \"الملف التجاري على Google\" بأسعار تبدأ من 19 دولارًا شهريًا.",
    heroTitle: "أفضل بديل لـ Localo لأصحاب المؤسسات في الإمارات",
    heroSubtitle:
      "يمكنك إدارة ملفك التجاري على Google مع الردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، وجدولة المشاركات للأحداث والعروض، وتحديث الملف. كل ذلك بأسعار تبدأ من 19 دولارًا شهريًا مع توفّر باقة مجانية.",
    whySwitch: [
      "إذا كنت تدير مطعمًا أو مقهى أو صالونًا أو متجرًا وتحتاج إلى إدارة متخصّصة لـ \"الملف التجاري على Google\" بدلًا من أدوات تتبّع الكلمات الرئيسية، فإنّ NNH AI Studio مصمّم خصيصًا لأصحاب المؤسسات.",
      "الفارق الأساسي هو نظام الردّ على المراجعات بالذكاء الاصطناعي بلغتَين في NNH AI Studio، حيث ينشئ ردودًا مخصّصة بالعربية والإنجليزية يمكنك مراجعتها واعتمادها قبل النشر، مع إمكانية الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم في باقة Pro.",
      "يقدّم NNH AI Studio أسعارًا واضحة: باقة Free لمؤسسة واحدة مع 15 ردًا بالذكاء الاصطناعي شهريًا، وباقة Pro بسعر 19 دولارًا شهريًا للمؤسسة الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية.",
    ],
    topFeatures: [
      {
        name: "الردود على المراجعات بالذكاء الاصطناعي بلغتَين",
        description:
          "إنشاء ردود مخصّصة على المراجعات بالعربية والإنجليزية مع إمكانية مراجعة المالك واعتمادها والردّ التلقائي في باقة Pro.",
      },
      {
        name: "مزامنة \"الملف التجاري على Google\"",
        description:
          "تعديل ساعات العمل وتفاصيل المؤسسة والصور مباشرة من لوحة التحكم وحفظها على Google.",
      },
      {
        name: "مشاركات وعروض Google",
        description:
          "جدولة المشاركات للأحداث والعروض وآخر الأخبار للحفاظ على تفاعل العملاء مع ملفك التجاري.",
      },
      {
        name: "تدقيق الملف التجاري",
        description:
          "تدقيق ملفك التجاري على Google لاكتشاف التفاصيل الناقصة وتعارض ساعات العمل ونقاط التحسين.",
      },
      {
        name: "بيانات الأداء",
        description:
          "اطّلع على كلمات البحث وإجراءات العملاء ومشاهدات الملف مباشرة من بيانات \"الملف التجاري على Google\".",
      },
      {
        name: "توسّع منخفض التكلفة للمؤسسات",
        description:
          "ابدأ مجانًا بمؤسسة واحدة، أو اشترك في باقة Pro بسعر 19 دولارًا شهريًا وأضِف مؤسسات إضافية مقابل 12 دولارًا شهريًا لكل مؤسسة.",
      },
    ],
    pricingComparison:
      "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية). بينما تبدأ أسعار Localo من 29 دولارًا شهريًا.",
    ctaText: "انتقِل من Localo إلى NNH AI Studio",
  },

  "brightlocal-alternative": {
    tool: "BrightLocal",
    toolUrl: "https://www.brightlocal.com",
    metaTitle:
      "أفضل بديل لـ BrightLocal في عام 2026 — NNH AI Studio | إدارة الملف التجاري بلغتَين",
    metaDescription:
      "هل تبحث عن بديل لـ BrightLocal؟ يوفّر NNH AI Studio ردودًا بالذكاء الاصطناعي على المراجعات بالعربية والإنجليزية وإدارة ملف Google وجدولة المشاركات بأسعار تبدأ من 19 دولارًا شهريًا.",
    heroTitle: "أفضل بديل لـ BrightLocal لأصحاب المؤسسات",
    heroSubtitle:
      "احصل على ردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، وجدولة لمشاركات Google، ومزامنة للملف التجاري — مصمّم خصيصًا لأصحاب المؤسسات في الإمارات بأسعار تبدأ من 19 دولارًا شهريًا.",
    whySwitch: [
      "تُعدّ BrightLocal باقة أدوات راسخة للسيو المحلي عبر منصات متعددة وتتضمّن إدارة الإشارات المرجعية وتقارير الوكالات. إذا كنت تدير مؤسسة ولا تحتاج إلى أدوات الإشارات المرجعية المعقدة، فإنّ NNH AI Studio يقدّم حلًا متخصّصًا ومباشرًا لـ \"الملف التجاري على Google\".",
      "يوفّر NNH AI Studio ردودًا على المراجعات بمساعدة الذكاء الاصطناعي باللغتين العربية والإنجليزية تعتمدها قبل النشر، إضافة إلى الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم في باقة Pro. ولا تقدّم BrightLocal ردودًا على المراجعات منشأة بالذكاء الاصطناعي.",
      "الأسعار مناسبة: ابدأ مجانًا بمؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا، أو اختَر باقة Pro بسعر 19 دولارًا شهريًا لمؤسستك الأولى و12 دولارًا شهريًا للمؤسسات الإضافية.",
    ],
    topFeatures: [
      {
        name: "الردود على المراجعات بالذكاء الاصطناعي بلغتَين",
        description:
          "ردود بالذكاء الاصطناعي بالعربية والإنجليزية ملائمة لأسلوب مؤسستك، مع إمكانية مراجعة المالك واعتمادها والردّ التلقائي في باقة Pro.",
      },
      {
        name: "مزامنة ملف Google وساعات العمل",
        description:
          "تحديث ساعات العمل وساعات العمل الخاصة في العطلات والصور والسمات مباشرة على Google.",
      },
      {
        name: "مشاركات الأحداث والعروض",
        description:
          "إنشاء وجدولة مشاركات Google للأحداث القادمة والعروض الترويجية والخاصة.",
      },
      {
        name: "تدقيق مدمج للملف التجاري",
        description:
          "اكتشاف النواقص والسمات المفقودة في ملفك التجاري على Google لإبقائه مكتملًا.",
      },
      {
        name: "كلمات البحث وبيانات الأداء",
        description:
          "تعرّف على كيفية عثور العملاء على مؤسستك في \"بحث Google\" و\"خرائط Google\".",
      },
      {
        name: "أسعار بسيطة ومحددة",
        description:
          "تتوفر باقة Free. وسعر باقة Pro هو 19 دولارًا شهريًا للمؤسسة الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية.",
      },
    ],
    pricingComparison:
      "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية). بينما تبدأ أسعار BrightLocal من 39 دولارًا شهريًا (تُدفع سنويًا) لباقة Track، و49 دولارًا شهريًا لباقة Manage، و59 دولارًا شهريًا لباقة Grow.",
    ctaText: "انتقِل من BrightLocal إلى NNH AI Studio",
  },

  "birdeye-alternative": {
    tool: "Birdeye",
    toolUrl: "https://birdeye.com",
    metaTitle:
      "أفضل بديل لـ Birdeye في عام 2026 — NNH AI Studio | إدارة اقتصادية للملف التجاري",
    metaDescription:
      "هل تبحث عن بديل اقتصادي لـ Birdeye؟ يوفّر NNH AI Studio ردودًا بالذكاء الاصطناعي على المراجعات بالعربية والإنجليزية وإدارة \"الملف التجاري على Google\" بأسعار تبدأ من 19 دولارًا شهريًا — بدلًا من 299 دولارًا شهريًا.",
    heroTitle: "أفضل بديل لـ Birdeye لأصحاب المؤسسات في الإمارات",
    heroSubtitle:
      "إدارة متخصّصة لـ \"الملف التجاري على Google\" وردود بالذكاء الاصطناعي على المراجعات بلغتَين تبدأ من 19 دولارًا شهريًا — دون عقود شركات كبرى أو ميزات معقدة لتجربة العملاء.",
    whySwitch: [
      "تُعدّ Birdeye منصة لتجربة العملاء للشركات الكبرى تغطي المراسلة والمحادثة الفورية والاستطلاعات والمراجعات عبر منصات متعددة. بالنسبة لأصحاب المؤسسات الذين يحتاجون أساسًا إلى إدارة \"الملف التجاري على Google\"، فإنّ ذلك يعني غالبًا الدفع مقابل أدوات لا يستخدمونها.",
      "يركّز NNH AI Studio تحديدًا على \"الملف التجاري على Google\" مع ردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، وجدولة المشاركات للأحداث والعروض، ومزامنة الملف مباشرة.",
      "فارق السعر كبير: يوفّر NNH AI Studio باقة Free وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية)، مقارنة بأسعار Birdeye المخصّصة التي تبدأ عادة من نحو 299 دولارًا شهريًا لكل مؤسسة.",
    ],
    topFeatures: [
      {
        name: "أسعار واضحة تبدأ من 19 دولارًا شهريًا",
        description:
          "ابدأ مجانًا، أو اختَر باقة Pro بسعر 19 دولارًا شهريًا لمؤسستك الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية — دون عقود سنوية.",
      },
      {
        name: "ردود بالذكاء الاصطناعي بالعربية والإنجليزية",
        description:
          "إنشاء ردود طبيعية على المراجعات بالعربية والإنجليزية مع اعتماد المالك أو الردّ التلقائي على تقييمات 4 و5 نجوم في باقة Pro.",
      },
      {
        name: "مزامنة \"الملف التجاري على Google\"",
        description:
          "تعديل ساعات العمل والصور وتفاصيل الملف مباشرة وحفظ التغييرات على Google.",
      },
      {
        name: "مشاركات الأحداث والعروض",
        description:
          "حافظ على نشاط ملفك على Google من خلال تحديثات مجدولة للأحداث والعروض الخاصة.",
      },
      {
        name: "تدقيق الملف التجاري",
        description:
          "راجِع بيانات مؤسستك على Google للتأكد من اكتمالها، وساعات العمل المفقودة، وفرص التحسين.",
      },
      {
        name: "بيانات الأداء على Google",
        description:
          "تتبّع المشاهدات وعبارات البحث والمكالمات الهاتفية وطلبات الاتجاهات من بيانات Google.",
      },
    ],
    pricingComparison:
      "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية). بينما تعتمد Birdeye أسعار شركات مخصّصة تبدأ من نحو 299 دولارًا شهريًا لكل مؤسسة مع اشتراط عقود سنوية.",
    ctaText: "انتقِل من Birdeye إلى NNH AI Studio",
  },
};

export function getAlternativeBySlug(
  slug: string,
  locale?: "en" | "ar"
): AlternativeData | undefined {
  if (locale === "ar") {
    return alternativesAr[slug] ?? alternatives[slug];
  }
  return alternatives[slug];
}

export function getAllAlternativeSlugs(): string[] {
  return Object.keys(alternatives);
}

