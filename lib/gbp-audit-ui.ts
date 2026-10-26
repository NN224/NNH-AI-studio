type GbpAuditLocale = "en" | "ar";

interface GbpAuditFaq {
  question: string;
  answer: string;
}

interface GbpAuditUiCopy {
  faqTitle: string;
  faqs: GbpAuditFaq[];
  heroBadge: string;
  heroTitle: string;
  heroAccent: string;
  heroDescription: string;
}

const GBP_AUDIT_UI_COPY: Record<GbpAuditLocale, GbpAuditUiCopy> = {
  en: {
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        question: "What does this check look at?",
        answer:
          "We compare your Google Business Profile with venues of the same type within 2 km: where you rank by review count, the top three nearby, your rating against the area average, and how recent your newest review is. We also check the basics customers look for: opening hours, website, phone number and photos.",
      },
      {
        question: "Where does the data come from?",
        answer:
          "Only from what Google shows publicly on Google Maps. We do not guess or estimate anything. If Google has too few similar venues near you, we say so instead of showing a rank.",
      },
      {
        question: "Is it free?",
        answer:
          "Yes. The check is free and needs no sign-up. It takes about 10 seconds.",
      },
      {
        question: "Why are some items checked only after I connect?",
        answer:
          "Google does not show review replies, recent posts, services or your business description publicly in a way we can read. Once you connect your profile, we check them in about two minutes.",
      },
      {
        question: "What affects my ranking on Google Maps?",
        answer:
          "Google ranks local results by relevance, distance and prominence. Review count, rating, review freshness, accurate categories and a complete profile all feed into prominence.",
      },
    ],
    heroBadge: "Free check · no sign-up",
    heroTitle: "How does your venue compare with the ones near you?",
    heroAccent: "the ones near you",
    heroDescription:
      "Search your venue and see where it stands on Google Maps against similar venues within 2 km, plus what is missing from your profile.",
  },
  ar: {
    faqTitle: "الأسئلة الشائعة",
    faqs: [
      {
        question: "ما الذي يتحقّق منه هذا الفحص؟",
        answer:
          "نقارن ملفك التجاري على Google بالمؤسسات المماثلة لمؤسستك ضمن نطاق 2 كم: ترتيبك حسب عدد المراجعات، وأعلى ثلاث مؤسسات قريبة، وتقييمك مقارنةً بمتوسط المنطقة، ومدى حداثة أحدث مراجعة لديك. ونتحقّق أيضًا من البيانات الأساسية التي يبحث عنها العملاء: ساعات العمل، والموقع الإلكتروني، ورقم الهاتف، والصور.",
      },
      {
        question: "من أين تأتي البيانات؟",
        answer:
          'من البيانات التي تعرضها Google للعموم على "خرائط Google" فقط، دون أي تخمين أو تقدير. وإذا كان عدد المؤسسات المماثلة القريبة منك غير كافٍ، نوضّح ذلك بدلًا من عرض ترتيب.',
      },
      {
        question: "هل الفحص مجاني؟",
        answer:
          "نعم، الفحص مجاني بالكامل ولا يتطلّب التسجيل، ويستغرق نحو 10 ثوانٍ.",
      },
      {
        question:
          "لماذا لا يتم التحقّق من بعض البنود إلا بعد ربط ملفي التجاري؟",
        answer:
          "لا تعرض Google للعموم الردود على المراجعات، والمشاركات الحديثة، والخدمات، ووصف المؤسسة بطريقة يمكننا قراءتها. وبعد ربط ملفك التجاري، نتحقّق منها خلال دقيقتين تقريبًا.",
      },
      {
        question: 'ما العوامل التي تؤثر في ترتيبي على "خرائط Google"؟',
        answer:
          "ترتّب Google النتائج المحلية حسب مدى الصلة، والمسافة، والشهرة. ويسهم في الشهرة عدد المراجعات، والتقييم، وحداثة المراجعات، ودقة الفئات، واكتمال الملف التجاري.",
      },
    ],
    heroBadge: "فحص مجاني · بدون تسجيل",
    heroTitle: "كيف تبدو مؤسستك مقارنةً بالمؤسسات القريبة منها؟",
    heroAccent: "بالمؤسسات القريبة منها",
    heroDescription:
      'ابحث عن مؤسستك واعرف موقعها على "خرائط Google" مقارنةً بالمؤسسات المماثلة ضمن نطاق 2 كم، وما الذي ينقص ملفك التجاري.',
  },
};

export function getGbpAuditUiCopy(locale: GbpAuditLocale): GbpAuditUiCopy {
  return GBP_AUDIT_UI_COPY[locale];
}
