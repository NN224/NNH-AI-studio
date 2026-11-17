// scripts/demo-data/morning-ritual.ts
// Fictional venue 3: a specialty coffee café in Al Quoz.
import type { VenueFixture } from "./types";

const DAYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

export const morningRitual: VenueFixture = {
  slug: "morning-ritual",
  name: "Morning Ritual Café",
  primaryCategory: { id: "gcid:cafe", displayName: "Cafe" },
  additionalCategories: [
    { id: "gcid:coffee_shop", displayName: "Coffee shop" },
    { id: "gcid:breakfast_restaurant", displayName: "Breakfast restaurant" },
  ],
  addressLines: ["Warehouse 22, Street 8", "Al Quoz Industrial Area 1"],
  latitude: 25.14273,
  longitude: 55.22684,
  phone: "+971 4 555 0103",
  website: "https://morning-ritual.nnh.ae",
  description:
    "Morning Ritual is a specialty coffee café in a converted Al Quoz warehouse, roasting single-origin beans in small batches on site. Our baristas pull espresso, pour-overs and cold brew alongside an all-day breakfast menu: sourdough toasts, shakshuka, granola bowls and pastries baked every morning. Quiet corners and fast Wi-Fi for laptop days, plus beans and brewing kits to take home.",
  hours: DAYS.map((day) => ({
    openDay: day,
    openTime: { hours: 7 },
    closeDay: day,
    closeTime: { hours: 19 },
  })),
  socials: {
    instagram: "https://www.instagram.com/morningritual.alquoz",
    facebook: "https://www.facebook.com/morningritual.alquoz",
    tiktok: "https://www.tiktok.com/@morningritual.alquoz",
    whatsapp: "https://wa.me/97145550103",
  },
  attributes: [
    { name: "attributes/serves_breakfast", valueType: "BOOL", values: [true] },
    { name: "attributes/serves_coffee", valueType: "BOOL", values: [true] },
    {
      name: "attributes/has_seating_outdoors",
      valueType: "BOOL",
      values: [true],
    },
    { name: "attributes/has_takeout", valueType: "BOOL", values: [true] },
    { name: "attributes/has_delivery", valueType: "BOOL", values: [true] },
    { name: "attributes/serves_vegetarian", valueType: "BOOL", values: [true] },
    { name: "attributes/wi_fi", valueType: "ENUM", values: ["free_wi_fi"] },
    { name: "attributes/has_restroom", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_credit_card", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_mobile_nfc", valueType: "BOOL", values: [true] },
    {
      name: "attributes/url_menu",
      valueType: "URL",
      uriValues: [{ uri: "https://morning-ritual.nnh.ae/menu" }],
    },
  ],
  galleryCategories: [
    "FOOD_AND_DRINK",
    "INTERIOR",
    "FOOD_AND_DRINK",
    "AT_WORK",
    "EXTERIOR",
    "FOOD_AND_DRINK",
  ],
  reviews: {
    count: 90,
    targetAverage: 4.8,
    aspects: ["coffee", "food_quality", "service", "ambiance", "value"],
    issues: ["waiting_time", "food_quality", "pricing", "seating"],
    en: {
      positive: {
        openers: [
          "Best flat white in Al Quoz.",
          "My favourite work-from-café spot.",
          "Hidden gem in the warehouses.",
          "Proper specialty coffee.",
          "Lovely little café.",
          "Great start to the weekend.",
          "Excellent coffee and breakfast.",
        ],
        details: [
          "The Ethiopian pour-over had amazing berry notes.",
          "Shakshuka was spicy and came with fresh sourdough.",
          "Baristas really know their stuff and take time to explain the beans.",
          "Wi-Fi is fast and there are plenty of sockets.",
          "Almond croissant was still warm.",
          "Cold brew is smooth, not bitter at all.",
          "Bought a bag of their house blend and it's even better at home.",
          "Calm music and lots of natural light.",
          "Avocado toast with chilli oil is addictive.",
        ],
        closers: [
          "Coming back tomorrow.",
          "Highly recommend.",
          "Worth the drive.",
          "My go-to now.",
          "Thanks team!",
        ],
      },
      neutral: {
        openers: ["Good coffee, slow service.", "Nice spot, limited seating."],
        details: [
          "It took 20 minutes to get two lattes on a Saturday morning.",
          "Hard to find a table after 10am on weekends.",
          "Pastries were sold out by noon.",
        ],
        closers: ["Go early.", "Still worth a visit."],
      },
      negative: {
        openers: ["Not great this time."],
        details: [
          "My order was wrong twice and the coffee was lukewarm.",
          "Staff seemed annoyed when I asked to change my order.",
        ],
        closers: ["Hope it improves."],
      },
    },
    ar: {
      positive: {
        openers: [
          "أفضل قهوة في القوز.",
          "كافيه رائع وهادئ.",
          "مكان مميز للفطور.",
        ],
        details: [
          "القهوة المقطرة طعمها غني ومميز.",
          "الشكشوكة لذيذة والخبز طازج.",
          "الباريستا محترفين ويشرحون أنواع البن.",
          "المكان هادئ ومناسب للشغل.",
        ],
        closers: ["أنصح فيه.", "صار مكاني المفضل."],
      },
      neutral: {
        openers: ["القهوة طيبة لكن المكان مزدحم."],
        details: ["ما لقينا طاولة في عطلة نهاية الأسبوع.", "الطلب تأخر شوي."],
        closers: ["الأفضل الحضور بدري."],
      },
      negative: {
        openers: ["تجربة غير موفقة."],
        details: ["الطلب كان غلط والقهوة باردة."],
        closers: ["نتمنى التحسن."],
      },
    },
    featured: [
      {
        rating: 5,
        lang: "en",
        daysAgo: 0.3,
        text: "Spent the whole morning working here. The Kenyan filter was outstanding and the barista Mia recommended a great pastry pairing. Quiet, bright and the Wi-Fi never dropped.",
      },
      {
        rating: 2,
        lang: "en",
        daysAgo: 1.5,
        text: "Coffee is good but I waited 25 minutes for a cappuccino and my avocado toast came out after my friend had finished eating. Saturday mornings need more staff.",
      },
      {
        rating: 5,
        lang: "ar",
        daysAgo: 2.7,
        text: "قهوة ممتازة وأجواء هادئة، الكرواسون باللوز طازج ولذيذ جداً.",
      },
      {
        rating: 5,
        lang: "en",
        daysAgo: 3.9,
        text: "Best cold brew in Dubai. Bought a bag of beans to take home too.",
      },
      {
        rating: 2,
        lang: "ar",
        daysAgo: 5.1,
        text: "الطلب وصل غلط مرتين والقهوة كانت فاترة، ما توقعت هالشي من مكان سمعته حلوة.",
      },
      { rating: 5, lang: "en", daysAgo: 6.6, text: null },
      {
        rating: 5,
        lang: "en",
        daysAgo: 8.3,
        text: "Lovely staff, great shakshuka, and they let my dog sit with us on the terrace.",
      },
    ],
    replies: {
      en: {
        positive: [
          "Thank you {name}! See you for your next cup.",
          "Thanks {name}, our baristas will love this. Enjoy the beans at home!",
          "{name}, thank you for spending your morning with us.",
          "So kind of you, {name}. Come try our new seasonal single origin soon.",
        ],
        neutral: [
          "Thanks for the feedback, {name}. Weekend mornings are busy and we've added an extra barista from 9 to 12.",
          "Thank you {name}. We're adding more seating in the courtyard this month.",
        ],
        negative: [
          "{name}, we're sorry we got your order wrong. Please show this reply on your next visit and your coffee is on us.",
          "Apologies, {name}. We've shared this with the team. Please reach us on WhatsApp so we can make it right.",
        ],
      },
      ar: {
        positive: [
          "شكراً {name}، ننتظرك على فنجان القهوة القادم.",
          "نشكرك {name} على كلامك الجميل.",
        ],
        neutral: ["شكراً {name} على ملاحظتك، أضفنا موظفين في أوقات الذروة."],
        negative: ["نعتذر منك {name}، قهوتك القادمة على حسابنا."],
      },
    },
  },
  posts: [
    {
      daysAgo: 6,
      topicType: "STANDARD",
      summary:
        "New seasonal single origin on the bar: a washed Ethiopian with jasmine and peach notes. Try it as a pour-over this week.",
      cta: { actionType: "LEARN_MORE", path: "/coffee" },
      photo: 1,
    },
    {
      daysAgo: 14,
      topicType: "OFFER",
      summary:
        "Laptop days: any coffee plus a pastry for AED 32, Sunday to Thursday before 11am.",
      offer: {
        termsConditions: "Sunday to Thursday, 7am to 11am. Dine-in only.",
      },
      event: {
        title: "Laptop Days Breakfast",
        startOffsetDays: 0,
        endOffsetDays: 30,
      },
      photo: 3,
    },
    {
      daysAgo: 28,
      topicType: "EVENT",
      summary:
        "Home brewing workshop: learn pour-over and AeroPress with our head roaster. Small group, beans included.",
      cta: { actionType: "SIGN_UP", path: "/workshops" },
      event: {
        title: "Home Brewing Workshop",
        startOffsetDays: 5,
        endOffsetDays: 5,
        startTime: "10:00",
        endTime: "12:00",
      },
      photo: 4,
    },
    {
      daysAgo: 45,
      topicType: "STANDARD",
      summary:
        "Our courtyard tables are back in the shade. Bring your book, we'll bring the cold brew.",
      photo: 5,
    },
    {
      daysAgo: 61,
      topicType: "STANDARD",
      summary: "قهوة باردة جديدة بنكهة الهيل، متوفرة طوال اليوم.",
      photo: 6,
    },
    {
      daysAgo: 79,
      topicType: "STANDARD",
      summary:
        "Fresh sourdough every morning from 7am. Get there early, it goes fast.",
      photo: 2,
    },
  ],
  suggestion:
    "Slow mornings start here. Our new seasonal pour-over pairs perfectly with a warm almond croissant. Open daily from 7am in Al Quoz.",
};
