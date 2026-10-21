/**
 * Content for the free local SEO checklist (/tools/seo-checklist).
 * Item ids are stored in visitors' localStorage, so keep them stable; when an
 * item's meaning changes, give it a new id instead of reusing the old one.
 */

export type ChecklistLocale = "en" | "ar";

export type ChecklistCategoryId =
  | "gbp"
  | "onpage"
  | "technical"
  | "reviews"
  | "citations"
  | "content";

export interface ChecklistItemContent {
  id: string;
  label: string;
  howTo: string;
}

export interface ChecklistCategoryContent {
  id: ChecklistCategoryId;
  title: string;
  items: ChecklistItemContent[];
}

const EN: ChecklistCategoryContent[] = [
  {
    id: "gbp",
    title: "Google Business Profile",
    items: [
      {
        id: "gbp-claim",
        label: "Claim and verify your Google Business Profile",
        howTo:
          "Go to business.google.com, search for your business, and follow the verification steps. Google offers verification by phone, text, email, or video depending on your business.",
      },
      {
        id: "gbp-info",
        label: "Complete all business information fields",
        howTo:
          "Fill in the business name, address, phone, website, hours, description, and attributes. A complete profile helps customers decide and gives Google more to match against searches.",
      },
      {
        id: "gbp-primary-cat",
        label: "Set the most specific primary category",
        howTo:
          "Choose the category that best describes your core business. Your primary category strongly affects which searches you appear in, so avoid generic categories when a specific one exists.",
      },
      {
        id: "gbp-secondary-cat",
        label: "Add relevant secondary categories",
        howTo:
          "Add categories for the other things you offer. Only add categories that are true for your business; irrelevant categories can hurt how you appear.",
      },
      {
        id: "gbp-description",
        label: "Write a clear description of up to 750 characters",
        howTo:
          "Describe your main services, your area, and what makes you different, using the words customers search for naturally. Do not stuff keywords.",
      },
      {
        id: "gbp-photos",
        label: "Upload at least 10 high-quality photos",
        howTo:
          "Include the exterior, the interior, your team, and your products or dishes. Add new photos regularly so customers see your business as it is today.",
      },
      {
        id: "gbp-posts",
        label: "Publish Google posts regularly",
        howTo:
          "Share updates, offers, and events. Google archives posts older than six months unless they have dates, so post at least weekly and add an image and a button to each one.",
      },
      {
        id: "gbp-attributes",
        label: "Fill in your business attributes",
        howTo:
          "Set attributes such as outdoor seating, Wi-Fi, payment options, and accessibility. Some searches only show businesses that have the matching attribute.",
      },
      {
        id: "gbp-special-hours",
        label: "Set special hours for Ramadan and public holidays",
        howTo:
          "Add special hours before each holiday or season so Google shows the right opening times on those dates instead of your regular hours.",
      },
      {
        id: "gbp-products",
        label: "Add products or services with descriptions and prices",
        howTo:
          "List your main products or services with descriptions, prices, and photos. This gives customers more detail and gives Google more content to match with searches.",
      },
    ],
  },
  {
    id: "onpage",
    title: "On-Page SEO",
    items: [
      {
        id: "onpage-titles",
        label: "Include your city or area in page titles",
        howTo:
          "Add your main location to page titles, for example 'Breakfast Café in Jumeirah | Your Café'. Keep each title under 60 characters and unique.",
      },
      {
        id: "onpage-meta",
        label: "Write a unique meta description for each page",
        howTo:
          "Mention your location and give a clear reason to click. Keep it under 155 characters and make each page's description different.",
      },
      {
        id: "onpage-h1",
        label: "Use one H1 heading with your service and area",
        howTo:
          "Give every page exactly one H1 that names the service and the area, for example 'Men's Barber Shop in Dubai Marina'.",
      },
      {
        id: "onpage-nap",
        label: "Show your name, address, and phone on every page",
        howTo:
          "Put them in the header or footer and make sure they match your Google Business Profile exactly.",
      },
      {
        id: "onpage-schema",
        label: "Add LocalBusiness structured data",
        howTo:
          "Add Schema.org LocalBusiness data to your homepage with your name, address, phone, hours, coordinates, and business type. Check it with Google's Rich Results Test.",
      },
      {
        id: "onpage-mobile",
        label: "Make the site easy to use on phones",
        howTo:
          "Check it on real phones and with PageSpeed Insights. Buttons must be easy to tap, text readable without zooming, and pages must not scroll sideways.",
      },
      {
        id: "onpage-speed",
        label: "Load pages in under 3 seconds",
        howTo:
          "Compress images (WebP), load images below the fold lazily, use caching and a CDN, and test with Google PageSpeed Insights.",
      },
      {
        id: "onpage-links",
        label: "Link related pages to each other",
        howTo:
          "Use descriptive link text and a clear structure where category pages link to each service or product page.",
      },
      {
        id: "onpage-local-content",
        label: "Write content about your local area",
        howTo:
          "Mention nearby landmarks, neighbourhoods, and events you take part in. This helps Google understand where you serve.",
      },
      {
        id: "onpage-contact",
        label: "Have a full contact page with a map",
        howTo:
          "Include your name, address, and phone, an embedded Google map, directions, parking information, and a contact form.",
      },
    ],
  },
  {
    id: "technical",
    title: "Technical SEO",
    items: [
      {
        id: "tech-ssl",
        label: "Serve the site over HTTPS",
        howTo:
          "Use an SSL certificate (free from Let's Encrypt or your host) and redirect every HTTP address to HTTPS.",
      },
      {
        id: "tech-responsive",
        label: "Make the layout work on every screen size",
        howTo:
          "Test on phones, tablets, and desktops. Images should resize and menus should work with touch.",
      },
      {
        id: "tech-pagespeed",
        label: "Pass Core Web Vitals (LCP, INP, CLS)",
        howTo:
          "Aim for LCP under 2.5 s, INP under 200 ms, and CLS under 0.1. Speed up the largest image or text block and avoid content that shifts while loading.",
      },
      {
        id: "tech-sitemap",
        label: "Submit an XML sitemap in Google Search Console",
        howTo:
          "Generate a sitemap of your important pages, submit it in Search Console, and keep it updated when pages are added or removed.",
      },
      {
        id: "tech-robots",
        label: "Configure robots.txt correctly",
        howTo:
          "Let search engines crawl your important pages, block admin and login pages, and never block the CSS or JavaScript your pages need.",
      },
      {
        id: "tech-broken",
        label: "Fix broken links (404 errors)",
        howTo:
          "Find them in Google Search Console, add 301 redirects for moved pages, and remove links to deleted pages.",
      },
      {
        id: "tech-structured",
        label: "Add structured data where it fits",
        howTo:
          "Use schema for LocalBusiness, products, services, FAQs, events, and breadcrumbs, and validate it with the Rich Results Test.",
      },
      {
        id: "tech-cwv",
        label: "Optimise images (WebP, lazy loading, alt text)",
        howTo:
          "Convert images to WebP, write descriptive alt text, lazy-load images below the fold, and set width and height to avoid layout shifts.",
      },
    ],
  },
  {
    id: "reviews",
    title: "Reviews & Reputation",
    items: [
      {
        id: "rev-count",
        label: "Build a steady flow of Google reviews",
        howTo:
          "Ask satisfied customers in person, by message, or with a QR code that opens your review link. A steady flow is better than many reviews at once.",
      },
      {
        id: "rev-rating",
        label: "Keep your average rating high",
        howTo:
          "Focus on the customer experience and act on negative feedback quickly. Never offer rewards for reviews; it breaks Google's policies.",
      },
      {
        id: "rev-respond",
        label: "Reply to every review within 48 hours",
        howTo:
          "Thank positive reviewers by name. For negative reviews, apologise, acknowledge the issue, and offer to continue the conversation privately.",
      },
      {
        id: "rev-strategy",
        label: "Make asking for reviews part of your routine",
        howTo:
          "Train staff to ask at the right moment, follow up after visits, and keep review cards or QR codes at the counter.",
      },
      {
        id: "rev-monitor",
        label: "Monitor mentions of your business online",
        howTo:
          "Set up Google Alerts for your business name and check social media mentions regularly.",
      },
      {
        id: "rev-negative",
        label: "Have a clear process for negative reviews",
        howTo:
          "Reply within 24 hours, stay calm and professional, move the conversation offline, and follow up until the issue is resolved. Never argue publicly.",
      },
      {
        id: "rev-widgets",
        label: "Show reviews on your website",
        howTo:
          "Feature real Google reviews on your homepage and service pages with the reviewer's name and rating.",
      },
      {
        id: "rev-diversify",
        label: "Collect reviews on other relevant platforms",
        howTo:
          "Depending on your business, also collect reviews on Facebook, TripAdvisor, or the delivery and booking apps your customers use.",
      },
    ],
  },
  {
    id: "citations",
    title: "Citations & Directories",
    items: [
      {
        id: "cit-nap",
        label: "Keep your name, address, and phone identical everywhere",
        howTo:
          "Check every online listing for the exact same business name, address, and phone number as your Google Business Profile.",
      },
      {
        id: "cit-top20",
        label: "List your business on the main maps and directories",
        howTo:
          "Make sure you are listed on Apple Maps (Apple Business Connect), Bing Places, Facebook, and the leading local directories in your country, and keep every listing up to date.",
      },
      {
        id: "cit-industry",
        label: "List on directories for your industry",
        howTo:
          "Use the platforms your customers already use, such as TripAdvisor or food delivery apps for restaurants and booking apps for salons.",
      },
      {
        id: "cit-local",
        label: "Join local business associations",
        howTo:
          "Get listed with your local chamber of commerce and business groups. They add trusted local links and citations.",
      },
      {
        id: "cit-aggregators",
        label: "Submit your details to data providers",
        howTo:
          "Some maps and apps take business data from providers such as Foursquare. Submit or correct your details there.",
      },
      {
        id: "cit-duplicates",
        label: "Find and remove duplicate listings",
        howTo:
          "Search for your business on Google Maps and the main directories, then claim, merge, or remove duplicates. Duplicates confuse customers and search engines.",
      },
      {
        id: "cit-monitor",
        label: "Review your listings every quarter",
        howTo:
          "Set a reminder to check all listings and update them right away when your address, phone, or hours change.",
      },
    ],
  },
  {
    id: "content",
    title: "Content & Blog",
    items: [
      {
        id: "content-blog",
        label: "Publish a useful local article every month",
        howTo:
          "Write about local events, seasonal offers, and practical tips for your customers, with your own photos.",
      },
      {
        id: "content-city",
        label: "Create pages for the areas you serve",
        howTo:
          "If you serve several areas, give each one its own page with content specific to that area, not the same text with a different name.",
      },
      {
        id: "content-service",
        label: "Create a detailed page for each main service",
        howTo:
          "Include prices or price ranges, frequent questions, real photos, and customer feedback, and link each page from your services page.",
      },
      {
        id: "content-cases",
        label: "Share real customer stories",
        howTo:
          "With the customer's permission, describe what they needed, what you did, and the result.",
      },
      {
        id: "content-events",
        label: "Cover local events and community activity",
        howTo:
          "Write about events you host, sponsor, or attend. It builds local relevance and can earn local links.",
      },
      {
        id: "content-faq",
        label: "Build a full FAQ page",
        howTo:
          "Answer the questions customers ask most often, keep answers short and clear, and add FAQ structured data.",
      },
      {
        id: "content-video",
        label: "Create short videos of your business",
        howTo:
          "Film a tour, your team at work, or how a service is done. Upload to YouTube with clear titles and embed the videos on your site.",
      },
    ],
  },
];

const AR: ChecklistCategoryContent[] = [
  {
    id: "gbp",
    title: "\"الملف التجاري على Google\"",
    items: [
      {
        id: "gbp-claim",
        label: "اطلب ملكية ملفك التجاري وأثبِتها",
        howTo:
          "انتقِل إلى business.google.com، وابحث عن مؤسستك، واتّبع خطوات إثبات الملكية. توفّر Google إثبات الملكية عبر الهاتف أو الرسائل النصية أو البريد الإلكتروني أو الفيديو حسب نوع مؤسستك.",
      },
      {
        id: "gbp-info",
        label: "أكمِل جميع معلومات مؤسستك",
        howTo:
          "أدخِل اسم المؤسسة والعنوان ورقم الهاتف والموقع الإلكتروني وساعات العمل والوصف والسمات. يساعد الملف المكتمل العملاء على اتخاذ القرار، ويمنح Google معلومات أكثر لمطابقة عمليات البحث.",
      },
      {
        id: "gbp-primary-cat",
        label: "اختَر الفئة الأساسية الأكثر دقة",
        howTo:
          "اختَر الفئة التي تصف نشاطك الرئيسي بأفضل شكل. تؤثّر الفئة الأساسية بشكل كبير في عمليات البحث التي تظهر فيها مؤسستك، لذا تجنّب الفئات العامة عند توفّر فئة أدقّ.",
      },
      {
        id: "gbp-secondary-cat",
        label: "أضِف فئات ثانوية مناسبة",
        howTo:
          "أضِف فئات للخدمات الأخرى التي تقدّمها. لا تُضِف إلا الفئات التي تنطبق فعلًا على مؤسستك، لأنّ الفئات غير المناسبة قد تؤثّر سلبًا في ظهورك.",
      },
      {
        id: "gbp-description",
        label: "اكتب وصفًا واضحًا لا يتجاوز 750 حرفًا",
        howTo:
          "صِف خدماتك الرئيسية والمنطقة التي تخدمها وما يميّز مؤسستك، واستخدِم الكلمات التي يبحث بها العملاء بشكل طبيعي. تجنّب تكرار الكلمات المفتاحية.",
      },
      {
        id: "gbp-photos",
        label: "حمِّل 10 صور عالية الجودة على الأقل",
        howTo:
          "أضِف صورًا للواجهة الخارجية والمكان من الداخل وفريق العمل ومنتجاتك أو أطباقك. أضِف صورًا جديدة بانتظام ليرى العملاء مؤسستك كما هي اليوم.",
      },
      {
        id: "gbp-posts",
        label: "انشر مشاركات على Google بانتظام",
        howTo:
          "شارِك آخر الأخبار والعروض والأحداث. تؤرشف Google المشاركات التي مرّ عليها أكثر من 6 أشهر ما لم يتم تحديد تواريخ لها، لذا انشر مرة واحدة أسبوعيًا على الأقل، وأضِف صورة وزر إجراء إلى كل مشاركة.",
      },
      {
        id: "gbp-attributes",
        label: "أكمِل سمات مؤسستك",
        howTo:
          "حدِّد السمات مثل الجلسات الخارجية وخدمة Wi-Fi وطرق الدفع والمزايا المتاحة لذوي الاحتياجات الخاصة. بعض عمليات البحث لا تعرض إلا المؤسسات التي تتضمّن السمة المطلوبة.",
      },
      {
        id: "gbp-special-hours",
        label: "حدِّد ساعات العمل الخاصّة في رمضان والعطلات الرسمية",
        howTo:
          "أضِف ساعات العمل الخاصّة قبل كل عطلة أو موسم، لكي تعرض Google مواعيد العمل الصحيحة في تلك التواريخ بدلًا من ساعات العمل المعتادة.",
      },
      {
        id: "gbp-products",
        label: "أضِف المنتجات أو الخدمات مع الوصف والأسعار",
        howTo:
          "اعرض منتجاتك أو خدماتك الرئيسية مع الوصف والأسعار والصور. يمنح ذلك العملاء تفاصيل أكثر، ويمنح Google محتوى إضافيًا لمطابقة عمليات البحث.",
      },
    ],
  },
  {
    id: "onpage",
    title: "تحسين محتوى صفحات الموقع",
    items: [
      {
        id: "onpage-titles",
        label: "أضِف اسم المدينة أو المنطقة إلى عناوين الصفحات",
        howTo:
          "أضِف موقعك الجغرافي الرئيسي إلى عنوان الصفحة، مثل: \"مقهى إفطار في جميرا | اسم مقهاك\". اجعل كل عنوان أقل من 60 حرفًا ومختلفًا عن عناوين الصفحات الأخرى.",
      },
      {
        id: "onpage-meta",
        label: "اكتب وصفًا تعريفيًا مختلفًا لكل صفحة",
        howTo:
          "اذكر موقعك الجغرافي وسببًا واضحًا للنقر. اجعل الوصف أقل من 155 حرفًا ومختلفًا لكل صفحة.",
      },
      {
        id: "onpage-h1",
        label: "استخدِم عنوان H1 واحدًا يذكر الخدمة والمنطقة",
        howTo:
          "خصِّص لكل صفحة عنوان H1 واحدًا فقط يذكر الخدمة والمنطقة، مثل: \"صالون حلاقة رجالي في دبي مارينا\".",
      },
      {
        id: "onpage-nap",
        label: "اعرض الاسم والعنوان ورقم الهاتف في كل صفحة",
        howTo:
          "أضِفها إلى أعلى الصفحة أو أسفلها، وتأكّد من أنها مطابقة تمامًا لما في ملفك التجاري على Google.",
      },
      {
        id: "onpage-schema",
        label: "أضِف بيانات LocalBusiness المنظَّمة",
        howTo:
          "أضِف بيانات Schema.org من نوع LocalBusiness إلى الصفحة الرئيسية، وتتضمّن الاسم والعنوان ورقم الهاتف وساعات العمل والإحداثيات ونوع النشاط. تحقّق منها باستخدام أداة \"اختبار النتائج الغنية\" من Google.",
      },
      {
        id: "onpage-mobile",
        label: "اجعل الموقع سهل الاستخدام على الهواتف",
        howTo:
          "جرِّب الموقع على هواتف حقيقية وباستخدام PageSpeed Insights. يجب أن تكون الأزرار سهلة النقر، والنص مقروءًا بدون تكبير، وألّا تتحرك الصفحة أفقيًا.",
      },
      {
        id: "onpage-speed",
        label: "اجعل الصفحات تُحمَّل خلال أقل من 3 ثوانٍ",
        howTo:
          "اضغط الصور بتنسيق WebP، وأجِّل تحميل الصور غير الظاهرة أعلى الصفحة، واستخدِم التخزين المؤقت وشبكة CDN، واختبِر الصفحات باستخدام PageSpeed Insights من Google.",
      },
      {
        id: "onpage-links",
        label: "اربط الصفحات المتعلقة ببعضها",
        howTo:
          "استخدِم نصوص روابط واضحة، ورتِّب الموقع بحيث ترتبط صفحات الفئات بصفحة كل خدمة أو منتج.",
      },
      {
        id: "onpage-local-content",
        label: "اكتب محتوى عن منطقتك",
        howTo:
          "اذكر المعالم والأحياء القريبة والأحداث التي تشارك فيها. يساعد ذلك Google على فهم المنطقة التي تخدمها.",
      },
      {
        id: "onpage-contact",
        label: "أنشِئ صفحة تواصل كاملة مع خريطة",
        howTo:
          "أضِف الاسم والعنوان ورقم الهاتف، وخريطة Google مضمّنة، والاتجاهات، ومعلومات مواقف السيارات، ونموذج تواصل.",
      },
    ],
  },
  {
    id: "technical",
    title: "التحسين التقني للموقع",
    items: [
      {
        id: "tech-ssl",
        label: "استخدِم بروتوكول HTTPS في الموقع",
        howTo:
          "استخدِم شهادة SSL (مجانًا من Let's Encrypt أو من مزوّد الاستضافة)، وأعِد توجيه جميع روابط HTTP إلى HTTPS.",
      },
      {
        id: "tech-responsive",
        label: "اجعل التصميم مناسبًا لجميع أحجام الشاشات",
        howTo:
          "جرِّب الموقع على الهواتف والأجهزة اللوحية وأجهزة الكمبيوتر. يجب أن يتغيّر حجم الصور تلقائيًا وأن تعمل القوائم باللمس.",
      },
      {
        id: "tech-pagespeed",
        label: "حقِّق مؤشرات أداء الويب الأساسية (LCP وINP وCLS)",
        howTo:
          "احرص على أن يكون LCP أقل من 2.5 ثانية، وINP أقل من 200 جزء من الثانية، وCLS أقل من 0.1. سرِّع تحميل أكبر صورة أو نص في الصفحة، وتجنّب تحرّك المحتوى أثناء التحميل.",
      },
      {
        id: "tech-sitemap",
        label: "أرسِل ملف Sitemap بتنسيق XML عبر Google Search Console",
        howTo:
          "أنشِئ ملف Sitemap يتضمّن صفحاتك المهمة، وأرسِله عبر Search Console، وحدِّثه عند إضافة صفحات أو حذفها.",
      },
      {
        id: "tech-robots",
        label: "اضبط ملف robots.txt بشكل صحيح",
        howTo:
          "اسمح لمحركات البحث بالزحف إلى صفحاتك المهمة، وامنعها من صفحات الإدارة وتسجيل الدخول، ولا تمنع ملفات CSS أو JavaScript التي تحتاجها الصفحات.",
      },
      {
        id: "tech-broken",
        label: "أصلِح الروابط المعطّلة (أخطاء 404)",
        howTo:
          "حدِّدها من Google Search Console، وأضِف إعادة توجيه 301 للصفحات التي تغيّر عنوانها، واحذف الروابط التي تؤدّي إلى صفحات محذوفة.",
      },
      {
        id: "tech-structured",
        label: "أضِف البيانات المنظَّمة حيث تناسب المحتوى",
        howTo:
          "استخدِم بيانات Schema للمؤسسة المحلية والمنتجات والخدمات والأسئلة الشائعة والأحداث ومسار التنقل، وتحقّق منها باستخدام أداة \"اختبار النتائج الغنية\".",
      },
      {
        id: "tech-cwv",
        label: "حسِّن الصور (WebP والتحميل المؤجَّل والنص البديل)",
        howTo:
          "حوِّل الصور إلى تنسيق WebP، واكتب نصًا بديلًا وصفيًا، وأجِّل تحميل الصور غير الظاهرة أعلى الصفحة، وحدِّد العرض والارتفاع لتجنّب تحرّك المحتوى.",
      },
    ],
  },
  {
    id: "reviews",
    title: "المراجعات والسمعة",
    items: [
      {
        id: "rev-count",
        label: "احرص على تدفّق منتظم لمراجعات Google",
        howTo:
          "اطلب المراجعات من العملاء الراضين شخصيًا أو برسالة أو باستخدام رمز استجابة سريعة يفتح رابط المراجعة. التدفّق المنتظم أفضل من الحصول على عدد كبير من المراجعات دفعة واحدة.",
      },
      {
        id: "rev-rating",
        label: "حافِظ على متوسط تقييم مرتفع",
        howTo:
          "ركِّز على تجربة العميل، وتعامَل مع الملاحظات السلبية بسرعة. لا تقدّم مكافآت مقابل المراجعات، لأنّ ذلك يخالف سياسات Google.",
      },
      {
        id: "rev-respond",
        label: "رُدّ على كل مراجعة خلال 48 ساعة",
        howTo:
          "اشكر أصحاب المراجعات الإيجابية بأسمائهم. وفي المراجعات السلبية، قدِّم اعتذارك، واعترِف بالمشكلة، واعرض متابعة الحديث بشكل خاص.",
      },
      {
        id: "rev-strategy",
        label: "اجعل طلب المراجعات جزءًا من عملك اليومي",
        howTo:
          "درِّب فريقك على طلب المراجعة في الوقت المناسب، وتابِع العملاء بعد زيارتهم، وضع بطاقات أو رموز استجابة سريعة عند نقطة الدفع.",
      },
      {
        id: "rev-monitor",
        label: "تابِع ما يُكتب عن مؤسستك على الإنترنت",
        howTo:
          "فعِّل \"تنبيهات Google\" لاسم مؤسستك، وراجِع الإشارات إليها على وسائل التواصل الاجتماعي بانتظام.",
      },
      {
        id: "rev-negative",
        label: "حدِّد طريقة واضحة للتعامل مع المراجعات السلبية",
        howTo:
          "رُدّ خلال 24 ساعة بأسلوب هادئ ومهني، وانقل الحديث إلى تواصل خاص، وتابِع حتى تُحَلّ المشكلة. تجنّب الجدال العلني.",
      },
      {
        id: "rev-widgets",
        label: "اعرض المراجعات على موقعك الإلكتروني",
        howTo:
          "اعرض مراجعات حقيقية من Google في الصفحة الرئيسية وصفحات الخدمات مع اسم صاحب المراجعة وتقييمه.",
      },
      {
        id: "rev-diversify",
        label: "اجمع المراجعات على المنصات المناسبة الأخرى",
        howTo:
          "حسب نشاطك، اجمع المراجعات أيضًا على Facebook أو TripAdvisor أو تطبيقات التوصيل والحجز التي يستخدمها عملاؤك.",
      },
    ],
  },
  {
    id: "citations",
    title: "الإشارات المرجعية والأدلة",
    items: [
      {
        id: "cit-nap",
        label: "وحِّد الاسم والعنوان ورقم الهاتف في كل مكان",
        howTo:
          "تحقّق من أنّ كل إدراج لمؤسستك على الإنترنت يستخدم نفس الاسم والعنوان ورقم الهاتف المذكورة في ملفك التجاري على Google.",
      },
      {
        id: "cit-top20",
        label: "أدرِج مؤسستك على الخرائط والأدلة الرئيسية",
        howTo:
          "تأكّد من وجود مؤسستك على \"خرائط Apple\" (Apple Business Connect) وBing Places وFacebook وأبرز الأدلة المحلية في بلدك، وحدِّث كل إدراج باستمرار.",
      },
      {
        id: "cit-industry",
        label: "أدرِج مؤسستك على الأدلة الخاصة بقطاعك",
        howTo:
          "استخدِم المنصات التي يستخدمها عملاؤك أصلًا، مثل TripAdvisor وتطبيقات توصيل الطعام للمطاعم، وتطبيقات الحجز للصالونات.",
      },
      {
        id: "cit-local",
        label: "انضم إلى جمعيات الأعمال المحلية",
        howTo:
          "أدرِج مؤسستك لدى غرفة التجارة المحلية ومجموعات الأعمال. فهي توفّر روابط وإشارات مرجعية محلية موثوقة.",
      },
      {
        id: "cit-aggregators",
        label: "أرسِل معلومات مؤسستك إلى مزوّدي البيانات",
        howTo:
          "تأخذ بعض الخرائط والتطبيقات بيانات المؤسسات من مزوّدين مثل Foursquare. أرسِل معلوماتك إليهم أو صحِّحها.",
      },
      {
        id: "cit-duplicates",
        label: "ابحث عن الإدراجات المكرّرة واحذفها",
        howTo:
          "ابحث عن مؤسستك على \"خرائط Google\" والأدلة الرئيسية، ثم اطلب ملكية الإدراجات المكرّرة أو ادمجها أو احذفها. تُربك الإدراجات المكرّرة العملاء ومحركات البحث.",
      },
      {
        id: "cit-monitor",
        label: "راجِع إدراجاتك كل 3 أشهر",
        howTo:
          "اضبط تذكيرًا لمراجعة جميع الإدراجات، وحدِّثها فورًا عند تغيير العنوان أو رقم الهاتف أو ساعات العمل.",
      },
    ],
  },
  {
    id: "content",
    title: "المحتوى والمدونة",
    items: [
      {
        id: "content-blog",
        label: "انشر مقالًا محليًا مفيدًا كل شهر",
        howTo:
          "اكتب عن الأحداث المحلية والعروض الموسمية والنصائح العملية لعملائك، مع صور من مؤسستك.",
      },
      {
        id: "content-city",
        label: "أنشِئ صفحات للمناطق التي تخدمها",
        howTo:
          "إذا كنت تخدم عدة مناطق، خصِّص لكل منطقة صفحة بمحتوى خاص بها، لا النص نفسه مع تغيير الاسم فقط.",
      },
      {
        id: "content-service",
        label: "أنشِئ صفحة مفصّلة لكل خدمة رئيسية",
        howTo:
          "أضِف الأسعار أو نطاقها، والأسئلة الشائعة، وصورًا حقيقية، وآراء العملاء، واربط كل صفحة من صفحة الخدمات.",
      },
      {
        id: "content-cases",
        label: "شارِك قصصًا حقيقية لعملائك",
        howTo:
          "بعد موافقة العميل، اذكر ما كان يحتاجه، وما قدّمته له، والنتيجة.",
      },
      {
        id: "content-events",
        label: "غطِّ الأحداث المحلية ونشاطك في المجتمع",
        howTo:
          "اكتب عن الأحداث التي تنظّمها أو ترعاها أو تحضرها. يعزّز ذلك صلتك بالمنطقة وقد يمنحك روابط محلية.",
      },
      {
        id: "content-faq",
        label: "أنشِئ صفحة شاملة للأسئلة الشائعة",
        howTo:
          "أجِب عن الأسئلة التي يطرحها العملاء كثيرًا بإجابات قصيرة وواضحة، وأضِف بيانات FAQ المنظَّمة.",
      },
      {
        id: "content-video",
        label: "أنشِئ مقاطع فيديو قصيرة لمؤسستك",
        howTo:
          "صوِّر جولة في المكان أو فريقك أثناء العمل أو طريقة تقديم خدمة. حمِّلها على YouTube بعناوين واضحة، وضمِّنها في موقعك الإلكتروني.",
      },
    ],
  },
];

export function getChecklistContent(
  locale: string,
): ChecklistCategoryContent[] {
  return locale === "ar" ? AR : EN;
}
