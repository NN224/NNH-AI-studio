export type FeatureRating = "yes" | "no" | "partial" | "coming-soon" | string;

export interface Feature {
  name: string;
  nnh: FeatureRating;
  competitor: FeatureRating;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ComparisonData {
  competitor: string;
  competitorUrl: string;
  tagline: string;
  metaDescription: string;
  heroSubtitle: string;
  features: Feature[];
  nnhPricing: string;
  competitorPricing: string;
  keyDifferences: string[];
  whoShouldChooseNnh: string;
  whoShouldChooseCompetitor: string;
  faqs: FAQItem[];
}

export const comparisons: Record<string, ComparisonData> = {
  "nnh-vs-localo": {
    competitor: "Localo",
    competitorUrl: "https://localo.com",
    tagline:
      "Google Business Profile management with bilingual AI review replies vs keyword-focused local SEO rank tracker",
    metaDescription:
      "Comparing NNH AI Studio vs Localo? Compare Google Business Profile management, bilingual Arabic & English AI review replies, and pricing for venue owners.",
    heroSubtitle:
      "Both tools serve local businesses, but with different focuses. See how NNH AI Studio's Google Business Profile management with Arabic and English AI replies compares to Localo's keyword tracking toolkit.",
    features: [
      {
        name: "Google Business Profile Management",
        nnh: "Full dashboard, profile & hours sync",
        competitor: "Basic profile editing",
      },
      {
        name: "AI Review Responses",
        nnh: "Arabic & English replies with owner approval",
        competitor: "Template-based suggestions",
      },
      {
        name: "Auto-Reply to 4-5 Star Reviews",
        nnh: "Available on Pro plan",
        competitor: "no",
      },
      {
        name: "Multi-Platform Support",
        nnh: "no",
        competitor: "Google Business Profile only",
      },
      {
        name: "Rank Tracking",
        nnh: "no",
        competitor: "Local keyword rank tracking",
      },
      {
        name: "Google Posts & Offers",
        nnh: "Events and offers scheduling",
        competitor: "Manual post creation",
      },
      {
        name: "Multi-Location Support",
        nnh: "Free (1 location), Pro $19/mo + $12/location",
        competitor: "Limited by plan tier",
      },
      {
        name: "Profile Audit",
        nnh: "Built-in GBP audit",
        competitor: "Local audit tool",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo (Free tier available)",
        competitor: "From $29/mo",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "no",
      },
    ],
    nnhPricing:
      "NNH AI Studio offers a Free tier with 1 location and 15 AI review replies per month. The Pro plan starts at $19/month for the first location and $12/month for each additional location (or $190/$120 yearly).",
    competitorPricing:
      "Localo offers plans starting at $29/month for a single location. Higher-tier plans unlock additional keywords and locations. They offer a 7-day free trial.",
    keyDifferences: [
      "NNH AI Studio is built for venue owners in the UAE (restaurants, cafes, lounges, salons, and shops) and focuses exclusively on Google Business Profile. It provides AI-powered review replies in Arabic and English that owners approve before publishing, with auto-replies for 4-5 star reviews on the Pro plan. Localo focuses primarily on local keyword rank tracking.",
      "Scope and features: NNH AI Studio does not offer rank tracking or geo-grid tracking. Instead, it provides active profile management, Google Posts with events and offers, direct hours and photo updates to Google, and performance insights.",
      "Pricing: NNH AI Studio includes a permanent Free tier (1 location, 15 AI replies/month) and Pro at $19/month ($12/month per extra location). Localo starts at $29/month.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you run a restaurant, cafe, salon, shop, or venue in the UAE and want to streamline Google Business Profile management with bilingual AI review replies in Arabic and English, scheduled posts for events and offers, and direct profile updates.",
    whoShouldChooseCompetitor:
      "Choose Localo if your primary requirement is local keyword rank tracking and monitoring search position movements on maps.",
    faqs: [
      {
        question: "Is NNH AI Studio a good alternative to Localo?",
        answer:
          "Yes, for venue owners looking for hands-on Google Business Profile management and bilingual review replies. NNH AI Studio provides Arabic and English AI replies with owner approval, Google Posts, and profile audits. If your primary need is keyword rank tracking, Localo specializes in that.",
      },
      {
        question: "Does NNH AI Studio support rank tracking?",
        answer:
          "No. NNH AI Studio focuses on Google Business Profile management, bilingual review responses, post scheduling, and performance insights. It does not provide rank tracking or geo-grid ranking.",
      },
      {
        question: "How does pricing compare between NNH AI Studio and Localo?",
        answer:
          "NNH AI Studio offers a Free plan (1 location, 15 AI replies/month) and Pro at $19/month ($12 each extra location). Localo starts at $29/month.",
      },
      {
        question: "Can I manage multiple locations?",
        answer:
          "Yes. On NNH AI Studio's Pro plan, you can manage your first location for $19/month and add additional locations for $12/month each.",
      },
    ],
  },

  "nnh-vs-brightlocal": {
    competitor: "BrightLocal",
    competitorUrl: "https://www.brightlocal.com",
    tagline:
      "Focused Google Business Profile management with Arabic & English AI replies vs established local marketing suite",
    metaDescription:
      "Comparing NNH AI Studio vs BrightLocal? Compare Google Business Profile management, bilingual AI review replies, citations, and pricing.",
    heroSubtitle:
      "BrightLocal is an established multi-platform local SEO suite with citation management. NNH AI Studio focuses specifically on Google Business Profile with bilingual AI review replies for venue owners.",
    features: [
      {
        name: "Google Business Profile Management",
        nnh: "Full dashboard, profile & hours sync",
        competitor: "GBP audit and management tools",
      },
      {
        name: "AI Review Responses",
        nnh: "Arabic & English replies with owner approval",
        competitor: "no",
      },
      {
        name: "Auto-Reply to 4-5 Star Reviews",
        nnh: "Available on Pro plan",
        competitor: "no",
      },
      {
        name: "Multi-Platform Support",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "Rank Tracking",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "Citation Management",
        nnh: "no",
        competitor: "Built-in citation tracker & builder",
      },
      {
        name: "Multi-Location Support",
        nnh: "Free (1 location), Pro $19/mo + $12/location",
        competitor: "yes",
      },
      {
        name: "Google Posts & Offers",
        nnh: "Events and offers scheduling",
        competitor: "partial",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo (Free tier available)",
        competitor: "From $39/mo",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "yes",
      },
    ],
    nnhPricing:
      "NNH AI Studio offers a Free plan (1 location, 15 AI replies/month) and Pro at $19/month ($12/month each additional location).",
    competitorPricing:
      "BrightLocal plans start at $39/month (billed annually) for Track, $49/month for Manage, and $59/month for Grow with citation building.",
    keyDifferences: [
      "BrightLocal is a comprehensive, multi-platform local SEO suite offering citation building, multi-directory listings, rank tracking, and white-label agency reporting. NNH AI Studio is focused on Google Business Profile management specifically for venues.",
      "Review management: NNH AI Studio provides AI review responses in Arabic and English that the venue owner can review and approve before publishing, with auto-reply available for 4-5 star reviews on Pro. BrightLocal does not offer AI review generation.",
      "Scope and fit: If you need citation building across dozens of directories, rank tracking, or white-label PDF reports, BrightLocal is designed for those needs. If you need simple, effective Google Business Profile management and bilingual review replies at $19/month, NNH AI Studio is the focused choice.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you want focused Google Business Profile management with bilingual Arabic and English AI review replies, event and offer posts, and performance insights for your venue without paying for complex SEO tools you don't need.",
    whoShouldChooseCompetitor:
      "Choose BrightLocal if you need citation building and management across directories, local rank tracking, white-label client reports, or an agency marketing suite.",
    faqs: [
      {
        question: "Is NNH AI Studio a BrightLocal alternative?",
        answer:
          "For Google Business Profile management and review responses, yes. NNH AI Studio specializes in bilingual Arabic and English AI review replies and Google profile management. For citation distribution across directories and rank tracking, BrightLocal provides those capabilities.",
      },
      {
        question: "Does NNH AI Studio track rankings or manage citations?",
        answer:
          "No. NNH AI Studio focuses strictly on Google Business Profile management, reviews, posts, and Google performance insights. It does not provide rank tracking or citation building.",
      },
      {
        question: "How does pricing compare?",
        answer:
          "NNH AI Studio offers a Free plan (1 location, 15 AI replies/mo) and Pro starts at $19/month ($12 each extra location). BrightLocal plans start at $39/month (billed annually).",
      },
      {
        question: "Can I manage multiple locations on NNH AI Studio?",
        answer:
          "Yes. On the Pro plan, you can add extra locations for $12/month each, with all features included.",
      },
    ],
  },

  "nnh-vs-birdeye": {
    competitor: "Birdeye",
    competitorUrl: "https://birdeye.com",
    tagline:
      "Focused Google Business Profile tool for venue owners vs enterprise customer experience suite",
    metaDescription:
      "Comparing NNH AI Studio vs Birdeye? Compare Google Business Profile management, bilingual AI review replies, and pricing.",
    heroSubtitle:
      "Birdeye is an enterprise customer experience platform covering multiple channels. NNH AI Studio is focused on Google Business Profile management and bilingual AI review replies for venue owners starting at $19/month.",
    features: [
      {
        name: "Google Business Profile Management",
        nnh: "Full dashboard, profile & hours sync",
        competitor: "Listings management across directories",
      },
      {
        name: "AI Review Responses",
        nnh: "Arabic & English replies with owner approval",
        competitor: "AI-assisted reply suggestions",
      },
      {
        name: "Auto-Reply to 4-5 Star Reviews",
        nnh: "Available on Pro plan",
        competitor: "Rules-based automated replies",
      },
      {
        name: "Multi-Platform Support",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "Rank Tracking",
        nnh: "no",
        competitor: "no",
      },
      {
        name: "Messaging & Webchat",
        nnh: "no",
        competitor: "Webchat, SMS, and messaging inbox",
      },
      {
        name: "Multi-Location Support",
        nnh: "Free (1 location), Pro $19/mo + $12/location",
        competitor: "Enterprise pricing per location",
      },
      {
        name: "Google Posts & Offers",
        nnh: "Events and offers scheduling",
        competitor: "Social media posting",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo (Free tier available)",
        competitor: "Custom pricing (est. $299+/mo)",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "yes",
      },
    ],
    nnhPricing:
      "NNH AI Studio offers a Free tier (1 location, 15 AI replies/month) and Pro at $19/month for the first location plus $12/month for each additional location.",
    competitorPricing:
      "Birdeye uses custom enterprise pricing, typically starting around $299/month per location with annual contracts required.",
    keyDifferences: [
      "Scope and channels: Birdeye is an enterprise customer experience suite covering messaging, SMS, webchat, surveys, payments, and reviews across many platforms. NNH AI Studio is focused specifically on Google Business Profile for venue owners.",
      "Bilingual AI review management: NNH AI Studio is built for the UAE market, generating personalized AI responses in both Arabic and English with owner approval workflows and automated replies for 4-5 star reviews on Pro.",
      "Pricing: Birdeye uses enterprise contracts typically starting around $299/month per location. NNH AI Studio offers a Free plan (1 location, 15 replies/month) and Pro at $19/month for the first location and $12/month for each additional location.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you are a venue owner in the UAE looking for an affordable, straightforward Google Business Profile management tool with bilingual Arabic and English AI review responses, post scheduling, and performance insights.",
    whoShouldChooseCompetitor:
      "Choose Birdeye if you need an enterprise multi-channel platform with unified webchat, SMS messaging, customer surveys, payments, and multi-directory listings.",
    faqs: [
      {
        question: "Why is NNH AI Studio so much more affordable than Birdeye?",
        answer:
          "NNH AI Studio focuses strictly on Google Business Profile management and bilingual review replies for local venues, avoiding the overhead of enterprise messaging, survey, and payment infrastructure.",
      },
      {
        question: "Does NNH AI Studio support platforms other than Google?",
        answer:
          "No. NNH AI Studio focuses exclusively on Google Business Profile.",
      },
      {
        question: "How does pricing compare?",
        answer:
          "NNH AI Studio has a Free plan (1 location, 15 AI replies/mo) and Pro starts at $19/month ($12 each extra location). Birdeye pricing typically starts at $299+/month per location.",
      },
      {
        question: "Can I manage multiple venues on NNH AI Studio?",
        answer:
          "Yes. On the Pro plan, you pay $19/month for the first location and $12/month for each additional location.",
      },
    ],
  },
};

export const comparisonsAr: Record<string, ComparisonData> = {
  "nnh-vs-localo": {
    competitor: "Localo",
    competitorUrl: "https://localo.com",
    tagline:
      "إدارة \"الملف التجاري على Google\" مع الردود بالذكاء الاصطناعي على المراجعات بلغتَين مقابل أداة لتتبّع الترتيب بالتركيز على الكلمات الرئيسية",
    metaDescription:
      "هل تقارن بين NNH AI Studio وLocalo؟ قارن بين إدارة \"الملف التجاري على Google\" والردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية والأسعار لأصحاب المؤسسات.",
    heroSubtitle:
      "تخدم كلتا الأداتين المؤسسات المحلية ولكن بتركيز مختلف. تعرّف على وجه المقارنة بين إدارة NNH AI Studio لـ \"الملف التجاري على Google\" مع الردود بالذكاء الاصطناعي باللغتين العربية والإنجليزية ومجموعة أدوات Localo لتتبّع الكلمات الرئيسية.",
    features: [
      {
        name: "إدارة \"الملف التجاري على Google\"",
        nnh: "لوحة تحكم كاملة ومزامنة للملف وساعات العمل",
        competitor: "تعديل أساسي للملف",
      },
      {
        name: "الردود على المراجعات بالذكاء الاصطناعي",
        nnh: "ردود بالعربية والإنجليزية مع اعتماد المالك",
        competitor: "اقتراحات مبنية على نماذج جاهزة",
      },
      {
        name: "الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم",
        nnh: "متاح في باقة Pro",
        competitor: "no",
      },
      {
        name: "دعم منصات متعددة",
        nnh: "no",
        competitor: "\"الملف التجاري على Google\" فقط",
      },
      {
        name: "تتبّع الترتيب",
        nnh: "no",
        competitor: "تتبّع ترتيب الكلمات الرئيسية محليًا",
      },
      {
        name: "مشاركات وعروض Google",
        nnh: "جدولة الأحداث والعروض",
        competitor: "إنشاء يدوي للمشاركات",
      },
      {
        name: "دعم المؤسسات المتعددة",
        nnh: "باقة Free (مؤسسة واحدة)، باقة Pro بسعر 19 دولارًا شهريًا + 12 دولارًا لكل مؤسسة",
        competitor: "محدود حسب مستوى الباقة",
      },
      {
        name: "تدقيق الملف التجاري",
        nnh: "تدقيق مدمج لـ \"الملف التجاري على Google\"",
        competitor: "أداة تدقيق محلية",
      },
      {
        name: "الأسعار (البداية)",
        nnh: "تبدأ من 19 دولارًا شهريًا (تتوفر باقة Free)",
        competitor: "تبدأ من 29 دولارًا شهريًا",
      },
      {
        name: "الوصول إلى واجهة برمجة التطبيقات (API)",
        nnh: "قريبًا",
        competitor: "no",
      },
    ],
    nnhPricing:
      "يوفّر NNH AI Studio باقة Free تتضمّن مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا على المراجعات. وتبدأ باقة Pro بسعر 19 دولارًا شهريًا للمؤسسة الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية (أو 190 / 120 دولارًا سنويًا).",
    competitorPricing:
      "تقدّم Localo باقات تبدأ من 29 دولارًا شهريًا لمؤسسة واحدة. وتتيح الباقات الأعلى كلمات رئيسية ومؤسسات إضافية، مع فترة تجريبية مجانية لمدة 7 أيام.",
    keyDifferences: [
      "صُمِّم NNH AI Studio لأصحاب المؤسسات في الإمارات (المطاعم والمقاهي والصالونات والمتاجر)، ويركّز حصرًا على \"الملف التجاري على Google\". يوفّر أداة للردّ على المراجعات بالذكاء الاصطناعي باللغتين العربية والإنجليزية يعتمدها المالك قبل النشر، مع إمكانية الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم في باقة Pro. بينما تركّز Localo بشكل أساسي على تتبّع ترتيب الكلمات الرئيسية محليًا.",
      "نطاق العمل والميزات: لا يوفّر NNH AI Studio تتبّع الترتيب أو التتبّع الجغرافي الميداني. بدلًا من ذلك، يوفّر إدارة فعّالة للملف، ومشاركات Google للأحداث والعروض، وتحديثات مباشرة لساعات العمل والصور على Google، وبيانات الأداء.",
      "الأسعار: يتضمّن NNH AI Studio باقة Free دائمة (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا)، وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية). بينما تبدأ أسعار Localo من 29 دولارًا شهريًا.",
    ],
    whoShouldChooseNnh:
      "اختَر NNH AI Studio إذا كنت تدير مطعمًا أو مقهى أو صالونًا أو متجرًا أو مؤسسة في الإمارات، وتريد تبسيط إدارة \"الملف التجاري على Google\" بردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، وجدولة المشاركات للأحداث والعروض، وتحديث الملف التجاري مباشرة.",
    whoShouldChooseCompetitor:
      "اختَر Localo إذا كان متطلبك الأساسي هو تتبّع ترتيب الكلمات الرئيسية محليًا ومراقبة تغيّر مواضع الظهور في البحث على الخرائط.",
    faqs: [
      {
        question: "هل يُعدّ NNH AI Studio بديلًا جيدًا لـ Localo؟",
        answer:
          "نعم، لأصحاب المؤسسات الباحثين عن إدارة مباشرة لـ \"الملف التجاري على Google\" وردود على المراجعات بلغتَين. يوفّر NNH AI Studio ردودًا بالذكاء الاصطناعي بالعربية والإنجليزية مع اعتماد المالك، ومشاركات Google، وتدقيق الملف التجاري. أما إذا كانت حاجتك الأساسية تتبّع ترتيب الكلمات الرئيسية، فإنّ Localo متخصّصة في ذلك.",
      },
      {
        question: "هل يدعم NNH AI Studio تتبّع الترتيب؟",
        answer:
          "لا. يركّز NNH AI Studio على إدارة \"الملف التجاري على Google\"، والردود على المراجعات بلغتَين، وجدولة المشاركات، وبيانات الأداء. ولا يوفّر تتبّع الترتيب أو الترتيب الجغرافي الميداني.",
      },
      {
        question: "كيف تُقارن الأسعار بين NNH AI Studio وLocalo؟",
        answer:
          "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا لكل مؤسسة إضافية). بينما تبدأ أسعار Localo من 29 دولارًا شهريًا.",
      },
      {
        question: "هل يمكنني إدارة مؤسسات متعددة؟",
        answer:
          "نعم. في باقة Pro من NNH AI Studio، يمكنك إدارة مؤسستك الأولى بسعر 19 دولارًا شهريًا وإضافة مؤسسات أخرى مقابل 12 دولارًا شهريًا لكل مؤسسة.",
      },
    ],
  },

  "nnh-vs-brightlocal": {
    competitor: "BrightLocal",
    competitorUrl: "https://www.brightlocal.com",
    tagline:
      "إدارة متخصّصة لـ \"الملف التجاري على Google\" بردود بالذكاء الاصطناعي بالعربية والإنجليزية مقابل باقة أدوات تسويق محلي راسخة",
    metaDescription:
      "هل تقارن بين NNH AI Studio وBrightLocal؟ قارن بين إدارة \"الملف التجاري على Google\" والردود بالذكاء الاصطناعي على المراجعات بلغتَين والإشارات المرجعية والأسعار.",
    heroSubtitle:
      "تُعدّ BrightLocal باقة متكاملة لتحسين محركات البحث المحلي عبر منصات متعددة مع إدارة الإشارات المرجعية. بينما يركّز NNH AI Studio تحديدًا على \"الملف التجاري على Google\" بردود بالذكاء الاصطناعي على المراجعات باللغتين لأصحاب المؤسسات.",
    features: [
      {
        name: "إدارة \"الملف التجاري على Google\"",
        nnh: "لوحة تحكم كاملة ومزامنة للملف وساعات العمل",
        competitor: "أدوات تدقيق وإدارة \"الملف التجاري على Google\"",
      },
      {
        name: "الردود على المراجعات بالذكاء الاصطناعي",
        nnh: "ردود بالعربية والإنجليزية مع اعتماد المالك",
        competitor: "no",
      },
      {
        name: "الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم",
        nnh: "متاح في باقة Pro",
        competitor: "no",
      },
      {
        name: "دعم منصات متعددة",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "تتبّع الترتيب",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "إدارة الإشارات المرجعية",
        nnh: "no",
        competitor: "أداة مدمجة لتتبّع وبناء الإشارات المرجعية",
      },
      {
        name: "دعم المؤسسات المتعددة",
        nnh: "باقة Free (مؤسسة واحدة)، باقة Pro بسعر 19 دولارًا شهريًا + 12 دولارًا لكل مؤسسة",
        competitor: "yes",
      },
      {
        name: "مشاركات وعروض Google",
        nnh: "جدولة الأحداث والعروض",
        competitor: "partial",
      },
      {
        name: "الأسعار (البداية)",
        nnh: "تبدأ من 19 دولارًا شهريًا (تتوفر باقة Free)",
        competitor: "تبدأ من 39 دولارًا شهريًا",
      },
      {
        name: "الوصول إلى واجهة برمجة التطبيقات (API)",
        nnh: "قريبًا",
        competitor: "yes",
      },
    ],
    nnhPricing:
      "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا (و12 دولارًا شهريًا لكل مؤسسة إضافية).",
    competitorPricing:
      "تبدأ باقات BrightLocal من 39 دولارًا شهريًا (تُدفع سنويًا) لباقة Track، و49 دولارًا شهريًا لباقة Manage، و59 دولارًا شهريًا لباقة Grow مع بناء الإشارات المرجعية.",
    keyDifferences: [
      "تُعدّ BrightLocal باقة شاملة للسيو المحلي عبر منصات متعددة، وتوفّر بناء الإشارات المرجعية، والإدراج في الأدلة المتعددة، وتتبّع الترتيب، وتقارير الوكالات المخصّصة. بينما يركّز NNH AI Studio على إدارة \"الملف التجاري على Google\" تحديدًا للمؤسسات.",
      "إدارة المراجعات: يوفّر NNH AI Studio ردودًا بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية يمكن لمالك المؤسسة مراجعتها واعتمادها قبل النشر، مع ميزة الردّ التلقائي على تقييمات 4 و5 نجوم في باقة Pro. ولا تقدّم BrightLocal إنشاء الردود بالذكاء الاصطناعي.",
      "النطاق والملاءمة: إذا كنت بحاجة إلى بناء الإشارات المرجعية عبر عشرات الأدلة، أو تتبّع الترتيب، أو تقارير PDF مخصّصة، فإنّ BrightLocal مصمّمة لهذه الاحتياجات. أما إذا كنت تبحث عن إدارة بسيطة وفعّالة لـ \"الملف التجاري على Google\" وردود على المراجعات بلغتَين بسعر 19 دولارًا شهريًا، فإنّ NNH AI Studio هو الخيار المتخصّص.",
    ],
    whoShouldChooseNnh:
      "اختَر NNH AI Studio إذا كنت تريد إدارة متخصّصة لـ \"الملف التجاري على Google\" مع ردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، ومشاركات للأحداث والعروض، وبيانات الأداء لمؤسستك دون دفع مبالغ إضافية لأدوات سيو معقدة لا تحتاج إليها.",
    whoShouldChooseCompetitor:
      "اختَر BrightLocal إذا كنت بحاجة إلى بناء وإدارة الإشارات المرجعية عبر الأدلة، أو تتبّع الترتيب محليًا، أو تقارير مخصّصة للعملاء، أو باقة تسويق للوكالات.",
    faqs: [
      {
        question: "هل يُعدّ NNH AI Studio بديلًا لـ BrightLocal؟",
        answer:
          "لإدارة \"الملف التجاري على Google\" والردّ على المراجعات، نعم. يتخصّص NNH AI Studio في الردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية وإدارة ملف Google. أما بالنسبة لنشر الإشارات المرجعية عبر الأدلة وتتبّع الترتيب، فتوفّر BrightLocal تلك الإمكانيات.",
      },
      {
        question: "هل يتتبّع NNH AI Studio الترتيب أو يدير الإشارات المرجعية؟",
        answer:
          "لا. يركّز NNH AI Studio حصرًا على إدارة \"الملف التجاري على Google\"، والمراجعات، والمشاركات، وبيانات الأداء على Google. ولا يوفّر تتبّع الترتيب أو بناء الإشارات المرجعية.",
      },
      {
        question: "كيف تُقارن الأسعار؟",
        answer:
          "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وتبدأ باقة Pro من 19 دولارًا شهريًا (و12 دولارًا لكل مؤسسة إضافية). وتبدأ باقات BrightLocal من 39 دولارًا شهريًا (تُدفع سنويًا).",
      },
      {
        question: "هل يمكنني إدارة مؤسسات متعددة في NNH AI Studio؟",
        answer:
          "نعم. في باقة Pro، يمكنك إضافة مؤسسات إضافية بسعر 12 دولارًا شهريًا لكل مؤسسة، مع تضمين جميع الميزات.",
      },
    ],
  },

  "nnh-vs-birdeye": {
    competitor: "Birdeye",
    competitorUrl: "https://birdeye.com",
    tagline:
      "أداة متخصّصة لـ \"الملف التجاري على Google\" لأصحاب المؤسسات مقابل منصة متكاملة لتجربة العملاء للشركات الكبرى",
    metaDescription:
      "هل تقارن بين NNH AI Studio وBirdeye؟ قارن بين إدارة \"الملف التجاري على Google\" والردود بالذكاء الاصطناعي على المراجعات بلغتَين والأسعار.",
    heroSubtitle:
      "تُعدّ Birdeye منصة لتجربة العملاء مخصّصة للشركات الكبرى وتغطي قنوات متعددة. بينما يركّز NNH AI Studio على إدارة \"الملف التجاري على Google\" والردود بالذكاء الاصطناعي على المراجعات بلغتَين لأصحاب المؤسسات بأسعار تبدأ من 19 دولارًا شهريًا.",
    features: [
      {
        name: "إدارة \"الملف التجاري على Google\"",
        nnh: "لوحة تحكم كاملة ومزامنة للملف وساعات العمل",
        competitor: "إدارة البيانات عبر أدلة متعددة",
      },
      {
        name: "الردود على المراجعات بالذكاء الاصطناعي",
        nnh: "ردود بالعربية والإنجليزية مع اعتماد المالك",
        competitor: "اقتراحات للردود بمساعدة الذكاء الاصطناعي",
      },
      {
        name: "الردّ التلقائي على المراجعات بتقييم 4 و5 نجوم",
        nnh: "متاح في باقة Pro",
        competitor: "ردود تلقائية مستندة إلى قواعد",
      },
      {
        name: "دعم منصات متعددة",
        nnh: "no",
        competitor: "yes",
      },
      {
        name: "تتبّع الترتيب",
        nnh: "no",
        competitor: "no",
      },
      {
        name: "المراسلة والمحادثة الفورية على الموقع",
        nnh: "no",
        competitor: "محادثة فورية، ورسائل نصية قصيرة، وصندوق بريد للرسائل",
      },
      {
        name: "دعم المؤسسات المتعددة",
        nnh: "باقة Free (مؤسسة واحدة)، باقة Pro بسعر 19 دولارًا شهريًا + 12 دولارًا لكل مؤسسة",
        competitor: "أسعار خاصة بالشركات لكل مؤسسة",
      },
      {
        name: "مشاركات وعروض Google",
        nnh: "جدولة الأحداث والعروض",
        competitor: "النشر على وسائل التواصل الاجتماعي",
      },
      {
        name: "الأسعار (البداية)",
        nnh: "تبدأ من 19 دولارًا شهريًا (تتوفر باقة Free)",
        competitor: "أسعار مخصّصة (تبدأ من نحو 299 دولارًا شهريًا)",
      },
      {
        name: "الوصول إلى واجهة برمجة التطبيقات (API)",
        nnh: "قريبًا",
        competitor: "yes",
      },
    ],
    nnhPricing:
      "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا للمؤسسة الأولى إضافة إلى 12 دولارًا شهريًا لكل مؤسسة إضافية.",
    competitorPricing:
      "تعتمد Birdeye أسعارًا مخصّصة للشركات، تبدأ عادة من نحو 299 دولارًا شهريًا لكل مؤسسة مع اشتراط عقود سنوية.",
    keyDifferences: [
      "النطاق والقنوات: تُعدّ Birdeye باقة لتجربة العملاء للشركات الكبرى تغطي الرسائل، والرسائل النصية القصيرة، والمحادثة الفورية، والاستطلاعات، والمدفوعات، والمراجعات عبر منصات متعددة. بينما يركّز NNH AI Studio تحديدًا على \"الملف التجاري على Google\" لأصحاب المؤسسات.",
      "إدارة المراجعات بالذكاء الاصطناعي بلغتَين: صُمِّم NNH AI Studio لسوق الإمارات، حيث ينشئ ردودًا مخصّصة بالذكاء الاصطناعي باللغتين العربية والإنجليزية مع إمكانية اعتماد المالك والردّ التلقائي على المراجعات بتقييم 4 و5 نجوم في باقة Pro.",
      "الأسعار: تعتمد Birdeye عقود شركات تبدأ عادة من نحو 299 دولارًا شهريًا لكل مؤسسة. بينما يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا شهريًا) وباقة Pro بسعر 19 دولارًا شهريًا للمؤسسة الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية.",
    ],
    whoShouldChooseNnh:
      "اختَر NNH AI Studio إذا كنت صاحب مؤسسة في الإمارات وتبحث عن أداة مباشرة ومناسبة التكلفة لإدارة \"الملف التجاري على Google\" مع ردود بالذكاء الاصطناعي على المراجعات باللغتين العربية والإنجليزية، وجدولة المشاركات، وبيانات الأداء.",
    whoShouldChooseCompetitor:
      "اختَر Birdeye إذا كنت بحاجة إلى منصة للشركات الكبرى متعدّدة القنوات تتضمّن محادثة فورية موحّدة، ورسائل نصية قصيرة، واستطلاعات رأي العملاء، والمدفوعات، والإدراج في الأدلة المتعددة.",
    faqs: [
      {
        question: "لماذا يُعدّ NNH AI Studio أقل تكلفة بكثير من Birdeye؟",
        answer:
          "يركّز NNH AI Studio حصرًا على إدارة \"الملف التجاري على Google\" والردود على المراجعات بلغتَين للمؤسسات المحلية، متجنبًا تكاليف البنية التحتية للمراسلة والاستطلاعات والمدفوعات الخاصة بالشركات الكبرى.",
      },
      {
        question: "هل يدعم NNH AI Studio منصات غير Google؟",
        answer:
          "لا. يركّز NNH AI Studio حصرًا على \"الملف التجاري على Google\".",
      },
      {
        question: "كيف تُقارن الأسعار؟",
        answer:
          "يوفّر NNH AI Studio باقة Free (مؤسسة واحدة و15 ردًا بالذكاء الاصطناعي شهريًا) وتبدأ باقة Pro من 19 دولارًا شهريًا (و12 دولارًا لكل مؤسسة إضافية). وتبدأ أسعار Birdeye عادة من 299 دولارًا شهريًا لكل مؤسسة.",
      },
      {
        question: "هل يمكنني إدارة مؤسسات متعددة في NNH AI Studio؟",
        answer:
          "نعم. في باقة Pro، تدفع 19 دولارًا شهريًا للمؤسسة الأولى و12 دولارًا شهريًا لكل مؤسسة إضافية.",
      },
    ],
  },
};

export function getComparisonBySlug(
  slug: string,
  locale?: "en" | "ar"
): ComparisonData | undefined {
  if (locale === "ar") {
    return comparisonsAr[slug] ?? comparisons[slug];
  }
  return comparisons[slug];
}

export function getAllComparisonSlugs(): string[] {
  return Object.keys(comparisons);
}

