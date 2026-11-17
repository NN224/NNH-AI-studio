// scripts/demo-data/velora.ts
// Fictional venue 1: a night club in Business Bay.
import type { VenueFixture } from "./types";

const night = (openDay: string, closeDay: string) => ({
  openDay,
  openTime: { hours: 22 },
  closeDay,
  closeTime: { hours: 3 },
});

export const velora: VenueFixture = {
  slug: "velora",
  name: "Velora Night Club",
  primaryCategory: { id: "gcid:night_club", displayName: "Night club" },
  additionalCategories: [
    { id: "gcid:cocktail_bar", displayName: "Cocktail bar" },
    { id: "gcid:event_venue", displayName: "Event venue" },
  ],
  addressLines: ["Level 2, Marasi Bay Plaza", "Marasi Drive, Business Bay"],
  latitude: 25.18483,
  longitude: 55.26721,
  phone: "+971 4 555 0101",
  website: "https://velora.nnh.ae",
  description:
    "Velora is Business Bay's late-night home for house, afro and R&B, with a canal-view terrace, a cocktail bar built around Arabian botanicals and a sound system tuned for the room. Resident DJs play Tuesday to Sunday, with guest artists every Friday. Tables and guest list can be booked online or by WhatsApp; smart dress code, 21+ with valid ID.",
  hours: [
    night("TUESDAY", "WEDNESDAY"),
    night("WEDNESDAY", "THURSDAY"),
    night("THURSDAY", "FRIDAY"),
    night("FRIDAY", "SATURDAY"),
    night("SATURDAY", "SUNDAY"),
    night("SUNDAY", "MONDAY"),
  ],
  socials: {
    instagram: "https://www.instagram.com/velora.nightclub.bb",
    facebook: "https://www.facebook.com/velora.nightclub.bb",
    tiktok: "https://www.tiktok.com/@velora.nightclub.bb",
    whatsapp: "https://wa.me/97145550101",
  },
  attributes: [
    { name: "attributes/serves_cocktails", valueType: "BOOL", values: [true] },
    {
      name: "attributes/has_live_performances",
      valueType: "BOOL",
      values: [true],
    },
    {
      name: "attributes/accepts_reservations",
      valueType: "BOOL",
      values: [true],
    },
    { name: "attributes/has_valet_parking", valueType: "BOOL", values: [true] },
    { name: "attributes/has_restroom", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_credit_card", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_mobile_nfc", valueType: "BOOL", values: [true] },
    {
      name: "attributes/has_wheelchair_accessible_entrance",
      valueType: "BOOL",
      values: [true],
    },
    {
      name: "attributes/url_menu",
      valueType: "URL",
      uriValues: [{ uri: "https://velora.nnh.ae/menu" }],
    },
  ],
  galleryCategories: [
    "INTERIOR",
    "INTERIOR",
    "AT_WORK",
    "FOOD_AND_DRINK",
    "EXTERIOR",
    "ADDITIONAL",
  ],
  reviews: {
    count: 140,
    targetAverage: 4.6,
    aspects: ["music", "service", "ambiance", "drinks", "entry", "value"],
    issues: ["waiting_time", "pricing", "staff_behavior", "crowding"],
    en: {
      positive: {
        openers: [
          "Best night out in Business Bay.",
          "Came for a friend's birthday and loved every minute.",
          "Easily our favourite club in Dubai right now.",
          "Great vibe from start to finish.",
          "Finally a club where the music is actually good.",
          "Went on a Friday and it was packed in the best way.",
          "Amazing night!",
          "Third time here and it keeps getting better.",
          "Such a stylish venue.",
          "Perfect spot for a big group.",
        ],
        details: [
          "The DJ kept the floor full until closing.",
          "Door staff were quick and polite, no attitude.",
          "Cocktails were strong and beautifully made, try the saffron sour.",
          "The terrace view over the canal is something else.",
          "Our table host checked on us all night without being pushy.",
          "Sound system is crisp, you can feel the bass without your ears ringing.",
          "Afro house set on Saturday was unreal.",
          "Booked a table on WhatsApp and everything was ready when we arrived.",
          "Lighting and production feel like a proper international club.",
          "Valet was fast even at 2am.",
          "Bar staff remembered our order the second round.",
          "Clean washrooms, which says a lot at 1am.",
        ],
        closers: [
          "Will be back next weekend.",
          "Highly recommend.",
          "Already planning the next visit.",
          "Worth every dirham.",
          "Ask for the terrace tables.",
          "10/10.",
          "Thank you to the whole team!",
        ],
      },
      neutral: {
        openers: [
          "Good music but a long wait to get in.",
          "Nice place, a bit pricey.",
          "Decent night overall.",
          "The venue is beautiful but it got very crowded.",
        ],
        details: [
          "We waited almost 40 minutes at the door even with a reservation.",
          "Drinks are good but on the expensive side for the size.",
          "Second half of the night the music got repetitive.",
          "Service at the bar slowed down a lot after midnight.",
          "AC could not keep up once the floor filled.",
        ],
        closers: [
          "Might try a weekday next time.",
          "Would come back for the right DJ.",
          "Okay for a one-off.",
        ],
      },
      negative: {
        openers: [
          "Disappointing experience this time.",
          "Not what we expected.",
          "Really poor door management.",
        ],
        details: [
          "We had a table booked and were still kept outside for an hour.",
          "Minimum spend was not explained when we booked.",
          "One of the security staff was rude to our group.",
          "Our bottle took over 30 minutes to arrive.",
        ],
        closers: [
          "Expected better for the price.",
          "Hope management looks into this.",
          "Won't rush back.",
        ],
      },
    },
    ar: {
      positive: {
        openers: [
          "أفضل سهرة في الخليج التجاري.",
          "المكان رائع والأجواء حلوة.",
          "من أحلى النوادي في دبي.",
          "تجربة ممتازة من أول دقيقة.",
          "سهرة ولا أروع.",
        ],
        details: [
          "الدي جي كان مبدع والموسيقى ما وقفت.",
          "الموظفين محترمين والاستقبال سريع.",
          "الكوكتيلات طعمها مميز والتقديم راقي.",
          "الإطلالة من التراس على القناة جميلة جداً.",
          "حجزنا طاولة بالواتساب وكل شي كان جاهز.",
          "الصوت والإضاءة على مستوى عالمي.",
        ],
        closers: [
          "أكيد بنرجع مرة ثانية.",
          "أنصح فيه وبقوة.",
          "شكراً للفريق كله.",
          "يستاهل كل درهم.",
        ],
      },
      neutral: {
        openers: ["المكان حلو بس الانتظار طويل.", "تجربة متوسطة."],
        details: [
          "انتظرنا عند الباب أكثر من نص ساعة.",
          "الأسعار مرتفعة شوي.",
          "الزحمة كانت كبيرة بعد منتصف الليل.",
        ],
        closers: ["ممكن نجرب يوم ثاني.", "يحتاج تنظيم أكثر."],
      },
      negative: {
        openers: ["تجربة مخيبة للأسف.", "ما كانت سهرة موفقة."],
        details: [
          "الحجز ما كان مسجل ووقفنا برا فترة طويلة.",
          "التعامل عند الباب ما كان لطيف.",
          "الطلب تأخر كثير.",
        ],
        closers: ["نتمنى يتحسن الوضع.", "ما أظن برجع قريب."],
      },
    },
    featured: [
      {
        rating: 5,
        lang: "en",
        daysAgo: 0.4,
        text: "Saturday's afro house night was incredible. The guest DJ played a three hour set and the terrace was buzzing until close. Our host Ana sorted everything for my sister's birthday, even the cake. Easily the best club experience we've had this year.",
      },
      {
        rating: 2,
        lang: "en",
        daysAgo: 1.3,
        text: "Booked a table for 6 and still waited 50 minutes outside. Once in, the music was great, but nobody told us about the minimum spend until the bill came. Please fix the door process.",
      },
      {
        rating: 5,
        lang: "ar",
        daysAgo: 2.1,
        text: "سهرة الخميس كانت خيالية، الموسيقى والإضاءة والخدمة كلها ممتازة. شكراً لفريق الحجوزات على الترتيب.",
      },
      {
        rating: 4,
        lang: "en",
        daysAgo: 3.6,
        text: "Great music and gorgeous venue. Drinks are pricey but well made. Only wish the AC was stronger once the floor filled up.",
      },
      {
        rating: 1,
        lang: "en",
        daysAgo: 4.9,
        text: "One of the door staff was really rude to my friends and refused entry without explaining why, even though we were on the guest list. Very disappointing.",
      },
      { rating: 5, lang: "en", daysAgo: 6.2, text: null },
      {
        rating: 5,
        lang: "en",
        daysAgo: 7.5,
        text: "Came on a Tuesday expecting it to be quiet, but the R&B night was a lot of fun. Friendly bar team and great saffron sour.",
      },
      {
        rating: 4,
        lang: "ar",
        daysAgo: 9.8,
        text: "المكان جميل والدي جي ممتاز، بس الانتظار عند الدخول كان طويل شوي.",
      },
    ],
    replies: {
      en: {
        positive: [
          "Thank you {name}! We're so glad you had a great night with us. See you on the dance floor soon.",
          "Thanks for the kind words, {name}. Our team will be happy to hear it. Come back for our Friday guest DJ!",
          "{name}, thank you for celebrating with us. We'll pass your message to the whole crew.",
          "Really appreciate it, {name}. Next time ask for the terrace tables, we'll save you a good spot.",
        ],
        neutral: [
          "Thanks for the honest feedback, {name}. We're working on faster entry on busy nights and hope to welcome you back on a weekday.",
          "Thank you {name}. We hear you on the wait and the crowd, and we've added more staff at the door on weekends.",
        ],
        negative: [
          "{name}, we're sorry your night wasn't what it should be. Please message us on WhatsApp so our manager can look into it personally.",
          "We apologise, {name}. This isn't the standard we hold ourselves to. Our guest relations team would like to hear more at hello@velora.nnh.ae.",
        ],
      },
      ar: {
        positive: [
          "شكراً لك {name}! سعداء إن السهرة عجبتك، ننتظرك مرة ثانية.",
          "نشكرك {name} على كلامك الجميل، وراح نوصل رسالتك للفريق.",
        ],
        neutral: [
          "شكراً {name} على ملاحظتك، نعمل على تسريع الدخول في الأيام المزدحمة.",
        ],
        negative: [
          "نعتذر منك {name}، تواصل معنا على الواتساب حتى يتابع المدير الموضوع شخصياً.",
        ],
      },
    },
  },
  posts: [
    {
      daysAgo: 2,
      topicType: "EVENT",
      summary:
        "This Friday: Velora Sessions with a three-hour afro house set on the terrace. Doors 10pm, tables filling fast.",
      cta: { actionType: "BOOK", path: "/book" },
      event: {
        title: "Velora Sessions: Afro House",
        startOffsetDays: 3,
        endOffsetDays: 3,
        startTime: "22:00",
        endTime: "03:00",
      },
      photo: 1,
    },
    {
      daysAgo: 9,
      topicType: "STANDARD",
      summary:
        "New on the menu: the Saffron Sour, our take on a classic with Emirati saffron and fresh citrus. Ask the bar team for a taste.",
      cta: { actionType: "LEARN_MORE", path: "/menu" },
      photo: 4,
    },
    {
      daysAgo: 16,
      topicType: "OFFER",
      summary:
        "Tuesday R&B night: ladies enjoy complimentary entry before midnight with guest list registration.",
      cta: { actionType: "SIGN_UP", path: "/guest-list" },
      offer: {
        couponCode: "RNBTUESDAY",
        termsConditions:
          "Guest list registration required. Valid Tuesdays before midnight. 21+ with valid ID.",
      },
      event: {
        title: "Ladies' R&B Tuesday",
        startOffsetDays: 0,
        endOffsetDays: 45,
      },
      photo: 2,
    },
    {
      daysAgo: 27,
      topicType: "STANDARD",
      summary:
        "Our canal-view terrace is open again now that the evenings are cooler. Book a terrace table for the best seat in Business Bay.",
      cta: { actionType: "BOOK", path: "/book" },
      photo: 5,
    },
    {
      daysAgo: 41,
      topicType: "STANDARD",
      summary:
        "Thank you to everyone who joined our anniversary weekend. Two nights, four DJs and one very full dance floor.",
      photo: 3,
    },
    {
      daysAgo: 55,
      topicType: "STANDARD",
      summary:
        "Planning a birthday or a team night out? Our hosts can arrange tables, cakes and a dedicated server. Message us to plan it.",
      cta: { actionType: "CALL" },
    },
    {
      daysAgo: 72,
      topicType: "STANDARD",
      summary:
        "سهرة الخميس مع الدي جي المقيم، أجواء آر أند بي وهيب هوب حتى الثالثة فجراً. احجز طاولتك الآن.",
      cta: { actionType: "BOOK", path: "/book" },
      photo: 6,
    },
    {
      daysAgo: 86,
      topicType: "STANDARD",
      summary:
        "Smart dress code reminder: collared shirts or smart tees, no sportswear. See you this weekend.",
    },
  ],
  suggestion:
    "Weekend plans sorted: Velora's resident DJs take over Thursday to Saturday, with the terrace open from 10pm. Reserve your table on WhatsApp and skip the queue.",
};
