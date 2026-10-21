/**
 * Text for the free Google Business Profile audit (/tools/gbp-audit).
 * Item ids match the weights and automatic checks in lib/gbp-audit/scoring.ts.
 */

export type AuditSectionId =
  | "profile-basics"
  | "visual-content"
  | "reviews-engagement"
  | "activity-updates"
  | "advanced-optimization";

export type AuditGradeId = "excellent" | "good" | "fair" | "needs_work";

export interface AuditItemContent {
  id: string;
  label: string;
  recommendation: string;
}

export interface AuditSectionContent {
  id: AuditSectionId;
  title: string;
  items: AuditItemContent[];
}

export interface AuditContent {
  sections: AuditSectionContent[];
  grades: Record<AuditGradeId, { label: string; message: string }>;
}

const EN: AuditContent = {
  sections: [
    {
      id: "profile-basics",
      title: "Profile Basics",
      items: [
        {
          id: "business-name",
          label: "Business name matches your real-world business name",
          recommendation:
            "Use exactly the name customers see on your sign and receipts. Adding keywords to the name breaks Google's guidelines and can get the profile suspended.",
        },
        {
          id: "primary-category",
          label: "Primary business category is set and accurate",
          recommendation:
            "Choose the most specific category for your core business, for example 'Italian restaurant' rather than 'Restaurant'. Your primary category strongly affects which searches you appear in.",
        },
        {
          id: "secondary-categories",
          label: "Relevant additional categories are set",
          recommendation:
            "Add categories for other things you offer. Only add categories that are true for your business.",
        },
        {
          id: "business-description",
          label: "Business description is complete (up to 750 characters)",
          recommendation:
            "Describe your main services, your area, and what makes you different, using the words customers search for naturally. Do not stuff keywords.",
        },
        {
          id: "nap-consistency",
          label: "Name, address and phone match your other listings",
          recommendation:
            "Use the same name, address, and phone on Google, Apple Maps, Facebook, and every directory. Different versions confuse customers and search engines.",
        },
      ],
    },
    {
      id: "visual-content",
      title: "Visual Content",
      items: [
        {
          id: "profile-photo",
          label: "Logo is uploaded and clear",
          recommendation:
            "Upload a clear logo (at least 250 × 250 px). It appears next to your name on Google Search and Google Maps.",
        },
        {
          id: "cover-photo",
          label: "Cover photo represents your business",
          recommendation:
            "Choose a cover photo that shows your venue, team, or best product. It is one of the first things customers see.",
        },
        {
          id: "photo-count",
          label: "At least 10 business photos are uploaded",
          recommendation:
            "Start with at least 10 good photos and keep adding new ones so customers see your business as it is today.",
        },
        {
          id: "photo-variety",
          label: "Photos include exterior, interior, team and products",
          recommendation:
            "Show the outside so people can find you, the inside, your team, and your products or dishes.",
        },
      ],
    },
    {
      id: "reviews-engagement",
      title: "Reviews & Engagement",
      items: [
        {
          id: "review-count",
          label: "You have 20 or more Google reviews",
          recommendation:
            "Ask satisfied customers for reviews in person or with a QR code that opens your review link. A steady flow of reviews helps customers trust you.",
        },
        {
          id: "review-rating",
          label: "Average rating is 4.0 stars or higher",
          recommendation:
            "Focus on a consistent customer experience and act on complaints quickly. Never offer rewards for reviews; it breaks Google's policies.",
        },
        {
          id: "review-responses",
          label: "You reply to all reviews, positive and negative",
          recommendation:
            "Replying shows customers you listen. Thank people for positive reviews and answer negative ones calmly with a way to resolve the issue.",
        },
        {
          id: "qa-section",
          label: "Social media profiles are linked to your profile",
          recommendation:
            "Add links to your Instagram, Facebook, TikTok, or other social profiles so customers can see more of your business.",
        },
      ],
    },
    {
      id: "activity-updates",
      title: "Activity & Updates",
      items: [
        {
          id: "google-posts",
          label: "You publish Google posts at least weekly",
          recommendation:
            "Share updates, offers, and events. Google archives posts older than six months unless they have dates, so post regularly to keep your profile fresh.",
        },
        {
          id: "hours-accurate",
          label: "Opening hours are accurate and up to date",
          recommendation:
            "Wrong hours send customers to a closed door and lead to bad reviews. Update your hours as soon as they change.",
        },
        {
          id: "special-hours",
          label: "Special hours are set for holidays and Ramadan",
          recommendation:
            "Add special hours before each holiday or season so Google shows the right times on those dates.",
        },
        {
          id: "products-services",
          label: "Products or services are listed with descriptions",
          recommendation:
            "List your main products or services with descriptions and prices to help customers decide.",
        },
      ],
    },
    {
      id: "advanced-optimization",
      title: "Advanced Optimization",
      items: [
        {
          id: "attributes",
          label: "Business attributes are filled in",
          recommendation:
            "Complete attributes such as payment methods, amenities, and accessibility. Some searches only show businesses with the matching attribute.",
        },
        {
          id: "website-link",
          label: "Website link works and uses UTM tracking",
          recommendation:
            "Check that the link opens and add UTM parameters (for example ?utm_source=google&utm_medium=gbp) to see visits from your profile in your analytics.",
        },
        {
          id: "messaging",
          label: "Menu or ordering link is set",
          recommendation:
            "If customers order or browse a menu, add the menu or ordering link so they can act directly from your profile.",
        },
        {
          id: "booking-link",
          label: "Booking or appointment link is set",
          recommendation:
            "If you take reservations or appointments, add a booking link so customers can book straight from your profile.",
        },
      ],
    },
  ],
  grades: {
    excellent: {
      label: "Excellent",
      message:
        "Your Google Business Profile is in very good shape. Keep it active with regular posts and replies.",
    },
    good: {
      label: "Good",
      message:
        "Your profile is in good shape with room to improve. Start with the recommendations below.",
    },
    fair: {
      label: "Fair",
      message:
        "Several important areas are incomplete. The recommendations below can improve how you appear.",
    },
    needs_work: {
      label: "Needs work",
      message:
        "Your profile has gaps that are likely hurting how you appear in local search. Start with the high-priority recommendations below.",
    },
  },
};

const AR: AuditContent = {
  sections: [
    {
      id: "profile-basics",
      title: "المعلومات الأساسية",
      items: [
        {
          id: "business-name",
          label: "اسم المؤسسة مطابق لاسمها الفعلي",
          recommendation:
            "استخدِم الاسم نفسه الذي يراه العملاء على اللافتة والفواتير. تخالف إضافة كلمات مفتاحية إلى الاسم إرشادات Google، وقد تؤدّي إلى تعليق الملف التجاري.",
        },
        {
          id: "primary-category",
          label: "الفئة الأساسية محدّدة ودقيقة",
          recommendation:
            "اختَر الفئة الأكثر دقة لنشاطك الرئيسي، مثل \"مطعم إيطالي\" بدلًا من \"مطعم\". تؤثّر الفئة الأساسية بشكل كبير في عمليات البحث التي تظهر فيها مؤسستك.",
        },
        {
          id: "secondary-categories",
          label: "الفئات الإضافية المناسبة محدّدة",
          recommendation:
            "أضِف فئات للخدمات الأخرى التي تقدّمها، ولا تُضِف إلا الفئات التي تنطبق فعلًا على مؤسستك.",
        },
        {
          id: "business-description",
          label: "وصف المؤسسة مكتمل (حتى 750 حرفًا)",
          recommendation:
            "صِف خدماتك الرئيسية والمنطقة التي تخدمها وما يميّز مؤسستك، واستخدِم الكلمات التي يبحث بها العملاء بشكل طبيعي. تجنّب تكرار الكلمات المفتاحية.",
        },
        {
          id: "nap-consistency",
          label: "الاسم والعنوان ورقم الهاتف مطابقة لإدراجاتك الأخرى",
          recommendation:
            "استخدِم الاسم والعنوان ورقم الهاتف نفسها على Google و\"خرائط Apple\" وFacebook وجميع الأدلة. تُربك الصيغ المختلفة العملاء ومحركات البحث.",
        },
      ],
    },
    {
      id: "visual-content",
      title: "الصور",
      items: [
        {
          id: "profile-photo",
          label: "الشعار محمَّل وواضح",
          recommendation:
            "حمِّل شعارًا واضحًا (250 × 250 بكسل على الأقل). يظهر الشعار بجانب اسم مؤسستك على \"بحث Google\" و\"خرائط Google\".",
        },
        {
          id: "cover-photo",
          label: "صورة الغلاف تعبّر عن مؤسستك",
          recommendation:
            "اختَر صورة غلاف تعرض مكانك أو فريقك أو أفضل منتجاتك، فهي من أول ما يراه العملاء.",
        },
        {
          id: "photo-count",
          label: "تمّ تحميل 10 صور على الأقل",
          recommendation:
            "ابدأ بـ 10 صور جيدة على الأقل، وأضِف صورًا جديدة باستمرار ليرى العملاء مؤسستك كما هي اليوم.",
        },
        {
          id: "photo-variety",
          label: "الصور تشمل الواجهة الخارجية والمكان من الداخل والفريق والمنتجات",
          recommendation:
            "اعرض الواجهة الخارجية ليسهل على العملاء العثور عليك، والمكان من الداخل، وفريق العمل، ومنتجاتك أو أطباقك.",
        },
      ],
    },
    {
      id: "reviews-engagement",
      title: "المراجعات والتفاعل",
      items: [
        {
          id: "review-count",
          label: "لديك 20 مراجعة أو أكثر على Google",
          recommendation:
            "اطلب المراجعات من العملاء الراضين شخصيًا أو باستخدام رمز استجابة سريعة يفتح رابط المراجعة. يساعد التدفّق المنتظم للمراجعات العملاء على الثقة بمؤسستك.",
        },
        {
          id: "review-rating",
          label: "متوسط التقييم 4.0 نجوم أو أعلى",
          recommendation:
            "ركِّز على تجربة ثابتة للعملاء، وتعامَل مع الشكاوى بسرعة. لا تقدّم مكافآت مقابل المراجعات، لأنّ ذلك يخالف سياسات Google.",
        },
        {
          id: "review-responses",
          label: "تردّ على جميع المراجعات الإيجابية والسلبية",
          recommendation:
            "يُظهر الردّ للعملاء أنك تستمع إليهم. اشكر أصحاب المراجعات الإيجابية، ورُدّ على المراجعات السلبية بهدوء مع طريقة لحلّ المشكلة.",
        },
        {
          id: "qa-section",
          label: "حسابات التواصل الاجتماعي مرتبطة بملفك التجاري",
          recommendation:
            "أضِف روابط حساباتك على Instagram وFacebook وTikTok أو غيرها، ليتعرّف العملاء على مؤسستك أكثر.",
        },
      ],
    },
    {
      id: "activity-updates",
      title: "النشاط والتحديثات",
      items: [
        {
          id: "google-posts",
          label: "تنشر مشاركات على Google أسبوعيًا على الأقل",
          recommendation:
            "شارِك آخر الأخبار والعروض والأحداث. تؤرشف Google المشاركات التي مرّ عليها أكثر من 6 أشهر ما لم يتم تحديد تواريخ لها، لذا انشر بانتظام ليبقى ملفك محدَّثًا.",
        },
        {
          id: "hours-accurate",
          label: "ساعات العمل صحيحة ومحدَّثة",
          recommendation:
            "تؤدّي ساعات العمل غير الصحيحة إلى وصول العملاء والمكان مُغلق، وإلى مراجعات سلبية. حدِّث ساعات العمل فور تغيّرها.",
        },
        {
          id: "special-hours",
          label: "ساعات العمل الخاصّة محدّدة للعطلات ورمضان",
          recommendation:
            "أضِف ساعات العمل الخاصّة قبل كل عطلة أو موسم، لكي تعرض Google المواعيد الصحيحة في تلك التواريخ.",
        },
        {
          id: "products-services",
          label: "المنتجات أو الخدمات مُدرجة مع الوصف",
          recommendation:
            "أضِف منتجاتك أو خدماتك الرئيسية مع الوصف والأسعار لمساعدة العملاء على الاختيار.",
        },
      ],
    },
    {
      id: "advanced-optimization",
      title: "تحسينات متقدّمة",
      items: [
        {
          id: "attributes",
          label: "سمات المؤسسة مكتملة",
          recommendation:
            "أكمِل السمات مثل طرق الدفع ووسائل الراحة والمزايا المتاحة لذوي الاحتياجات الخاصة. بعض عمليات البحث لا تعرض إلا المؤسسات التي تتضمّن السمة المطلوبة.",
        },
        {
          id: "website-link",
          label: "رابط الموقع الإلكتروني يعمل ويتضمّن تتبّع UTM",
          recommendation:
            "تأكّد من أنّ الرابط يفتح، وأضِف معلمات UTM (مثل ?utm_source=google&utm_medium=gbp) لتعرف عدد الزيارات القادمة من ملفك التجاري في أداة التحليلات.",
        },
        {
          id: "messaging",
          label: "رابط قائمة الطعام أو الطلب محدّد",
          recommendation:
            "إذا كان عملاؤك يطلبون أو يتصفّحون قائمة الطعام، أضِف رابط القائمة أو الطلب ليتمكّنوا من ذلك مباشرةً من ملفك التجاري.",
        },
        {
          id: "booking-link",
          label: "رابط الحجز أو المواعيد محدّد",
          recommendation:
            "إذا كنت تستقبل الحجوزات أو المواعيد، أضِف رابط الحجز ليتمكّن العملاء من الحجز مباشرةً من ملفك التجاري.",
        },
      ],
    },
  ],
  grades: {
    excellent: {
      label: "ممتاز",
      message:
        "ملفك التجاري على Google في حالة جيدة جدًا. حافِظ على نشاطه بنشر المشاركات والردّ على المراجعات بانتظام.",
    },
    good: {
      label: "جيد",
      message:
        "ملفك التجاري في حالة جيدة، ويمكن تحسينه أكثر. ابدأ بالتوصيات التالية.",
    },
    fair: {
      label: "مقبول",
      message:
        "عدة جوانب مهمة غير مكتملة. يمكن للتوصيات التالية تحسين ظهور مؤسستك.",
    },
    needs_work: {
      label: "يحتاج إلى تحسين",
      message:
        "توجد نواقص في ملفك التجاري قد تؤثّر في ظهورك في نتائج البحث المحلية. ابدأ بالتوصيات ذات الأولوية العالية التالية.",
    },
  },
};

export function getAuditContent(locale: string): AuditContent {
  return locale === "ar" ? AR : EN;
}
