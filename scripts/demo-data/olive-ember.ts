// scripts/demo-data/olive-ember.ts
// Fictional venue 2: a Mediterranean grill restaurant in Jumeirah.
import type { HoursPeriod, VenueFixture } from "./types";

const DAYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const hours: HoursPeriod[] = DAYS.map((day, i) => {
  const late = day === "FRIDAY" || day === "SATURDAY";
  return {
    openDay: day,
    openTime: { hours: 12 },
    closeDay: late ? DAYS[(i + 1) % 7] : day,
    closeTime: late ? { hours: 0, minutes: 30 } : { hours: 23, minutes: 30 },
  };
});

export const oliveEmber: VenueFixture = {
  slug: "olive-ember",
  name: "Olive & Ember Restaurant",
  primaryCategory: { id: "gcid:restaurant", displayName: "Restaurant" },
  additionalCategories: [
    {
      id: "gcid:mediterranean_restaurant",
      displayName: "Mediterranean restaurant",
    },
    { id: "gcid:grill", displayName: "Grill" },
  ],
  addressLines: ["Villa 14, Al Wasl Road", "Jumeirah 1"],
  latitude: 25.21842,
  longitude: 55.25317,
  phone: "+971 4 555 0102",
  website: "https://olive-ember.nnh.ae",
  description:
    "Olive & Ember is a neighbourhood Mediterranean grill on Al Wasl Road, cooking over olive wood in an open kitchen. Expect mezze made fresh every morning, line-caught fish, slow-roasted lamb shoulder and bread from our own oven. Shaded garden seating, a family-friendly weekend brunch and private dining for up to 18 guests. Reservations recommended for dinner.",
  hours,
  socials: {
    instagram: "https://www.instagram.com/oliveandember.jumeirah",
    facebook: "https://www.facebook.com/oliveandember.jumeirah",
    tiktok: "https://www.tiktok.com/@oliveandember.jumeirah",
    whatsapp: "https://wa.me/97145550102",
  },
  attributes: [
    { name: "attributes/serves_dinner", valueType: "BOOL", values: [true] },
    { name: "attributes/serves_lunch", valueType: "BOOL", values: [true] },
    {
      name: "attributes/accepts_reservations",
      valueType: "BOOL",
      values: [true],
    },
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
    {
      name: "attributes/has_wheelchair_accessible_entrance",
      valueType: "BOOL",
      values: [true],
    },
    {
      name: "attributes/url_menu",
      valueType: "URL",
      uriValues: [{ uri: "https://olive-ember.nnh.ae/menu" }],
    },
  ],
  galleryCategories: [
    "FOOD_AND_DRINK",
    "FOOD_AND_DRINK",
    "INTERIOR",
    "EXTERIOR",
    "FOOD_AND_DRINK",
    "AT_WORK",
  ],
  reviews: {
    count: 120,
    targetAverage: 4.4,
    aspects: ["food_quality", "service", "ambiance", "value", "cleanliness"],
    issues: ["waiting_time", "food_quality", "pricing", "staff_behavior"],
    en: {
      positive: {
        openers: [
          "Lovely dinner in a beautiful garden.",
          "One of the best Mediterranean spots in Jumeirah.",
          "Our new Friday lunch place.",
          "Delicious food and warm service.",
          "Took my parents here and they loved it.",
          "Really impressed.",
          "Fantastic brunch with the kids.",
          "Such a cosy restaurant.",
        ],
        details: [
          "The lamb shoulder fell off the bone and the bread is straight from the oven.",
          "Mezze platter was generous and everything tasted fresh.",
          "The grilled sea bream was cooked perfectly.",
          "Our waiter Joseph gave great recommendations.",
          "Garden seating is shaded and the misting fans help a lot.",
          "Hummus with spiced lamb is a must.",
          "Portions are big, we had leftovers to take home.",
          "Kids menu is simple but good, and staff were patient with our toddler.",
          "Kunafa for dessert was the highlight.",
          "Fresh lemonade with mint was perfect on a hot day.",
        ],
        closers: [
          "Will definitely be back.",
          "Highly recommend booking ahead on weekends.",
          "Great value for Jumeirah.",
          "Five stars from our family.",
          "Thank you for a lovely evening.",
        ],
      },
      neutral: {
        openers: [
          "Food was good, service was slow.",
          "Nice atmosphere, average mains.",
          "Decent but not memorable.",
        ],
        details: [
          "We waited 35 minutes for our mains on a Thursday night.",
          "The fish was slightly overcooked.",
          "A bit expensive for the portion of the grilled prawns.",
          "Inside got quite noisy when it was full.",
        ],
        closers: [
          "Might give it another try.",
          "Starters were the best part.",
          "Okay overall.",
        ],
      },
      negative: {
        openers: ["Disappointing dinner.", "Not up to the usual standard."],
        details: [
          "Our order was forgotten and we waited over an hour.",
          "The lamb was cold when it arrived and nobody checked on us.",
          "We were charged for a dish we sent back.",
        ],
        closers: ["Expected much better.", "Hope this was a one-off."],
      },
    },
    ar: {
      positive: {
        openers: [
          "مطعم رائع والأكل لذيذ جداً.",
          "من أفضل المطاعم في جميرا.",
          "تجربة جميلة مع العائلة.",
        ],
        details: [
          "المشاوي طازجة والخبز من الفرن مباشرة.",
          "الحمص والمتبل على أصولهم.",
          "الجلسة الخارجية في الحديقة مريحة.",
          "الخدمة سريعة والموظفين ودودين.",
          "الكنافة كانت ختام مميز.",
        ],
        closers: ["أنصح فيه.", "أكيد بنرجع.", "شكراً على الضيافة."],
      },
      neutral: {
        openers: ["الأكل طيب لكن الخدمة بطيئة.", "تجربة عادية."],
        details: [
          "انتظرنا الطلب أكثر من نص ساعة.",
          "الأسعار مرتفعة مقارنة بالكمية.",
        ],
        closers: ["ممكن نجرب مرة ثانية.", "يحتاج تحسين."],
      },
      negative: {
        openers: ["تجربة سيئة للأسف."],
        details: ["الطلب وصل بارد وما أحد اهتم.", "نسوا طلبنا وانتظرنا كثير."],
        closers: ["ما أنصح فيه حالياً."],
      },
    },
    featured: [
      {
        rating: 5,
        lang: "en",
        daysAgo: 0.6,
        text: "Celebrated our anniversary in the garden and it was perfect. The slow-roasted lamb is the best I've had in Dubai, and the staff surprised us with a little dessert plate. Thank you!",
      },
      {
        rating: 1,
        lang: "en",
        daysAgo: 1.8,
        text: "Waited over an hour for our mains on Saturday and when the food came the fish was cold. The waiter apologised but nobody from management came over. Not acceptable at these prices.",
      },
      {
        rating: 4,
        lang: "en",
        daysAgo: 2.9,
        text: "Great mezze and lovely bread. Mains took a while but were worth it.",
      },
      {
        rating: 5,
        lang: "ar",
        daysAgo: 4.2,
        text: "أكل لذيذ وخدمة ممتازة، المشاوي على الفحم طعمها رائع والجلسة في الحديقة جميلة.",
      },
      {
        rating: 2,
        lang: "en",
        daysAgo: 5.5,
        text: "Food was okay but we were charged for the prawns we sent back because they were overcooked. Had to argue to get it removed from the bill.",
      },
      { rating: 5, lang: "en", daysAgo: 7.1, text: null },
      {
        rating: 3,
        lang: "en",
        daysAgo: 8.4,
        text: "Brunch was nice and the kids enjoyed it, but it was very busy and service was stretched.",
      },
      {
        rating: 5,
        lang: "en",
        daysAgo: 10.2,
        text: "Best hummus in Jumeirah, no contest. Friendly team too.",
      },
      {
        rating: 4,
        lang: "ar",
        daysAgo: 11.6,
        text: "المطعم حلو والأكل طازج، بس المكان كان مزدحم وقت الغداء.",
      },
    ],
    replies: {
      en: {
        positive: [
          "Thank you {name}! Our kitchen team will be thrilled. We look forward to welcoming you back to the garden soon.",
          "Thanks so much, {name}. So glad you enjoyed the food. Next time try the kunafa if you haven't yet!",
          "{name}, thank you for dining with us and for the lovely review.",
          "We appreciate you, {name}. See you at the next family brunch!",
        ],
        neutral: [
          "Thank you for the feedback, {name}. We've added staff on busy evenings so mains reach the table faster. We'd love another chance.",
          "Thanks {name}. We've shared your comments with our chef and hope to make your next visit a five-star one.",
        ],
        negative: [
          "{name}, we're truly sorry. This isn't how we want any guest to feel. Please contact us at hello@olive-ember.nnh.ae so our manager can make it right.",
          "We apologise, {name}. We've reviewed this with the team. Please call us on +971 4 555 0102 and ask for the restaurant manager.",
        ],
      },
      ar: {
        positive: [
          "شكراً جزيلاً {name}، سعداء إن الأكل عجبكم. ننتظركم مرة ثانية.",
          "نشكرك {name} على زيارتك وكلامك الجميل.",
        ],
        neutral: [
          "شكراً {name} على ملاحظتك، نعمل على تسريع الخدمة في أوقات الذروة.",
        ],
        negative: ["نعتذر منك {name}، نرجو التواصل معنا حتى نصحح الموقف."],
      },
    },
  },
  posts: [
    {
      daysAgo: 4,
      topicType: "STANDARD",
      summary:
        "Our new autumn menu is here: chargrilled octopus, fig and halloumi salad, and slow-roasted lamb shoulder for two. Book your table in the garden.",
      cta: { actionType: "BOOK", path: "/reserve" },
      photo: 1,
    },
    {
      daysAgo: 12,
      topicType: "OFFER",
      summary:
        "Weekday lunch set: two courses and a fresh lemonade for AED 85, Monday to Thursday, 12 to 4pm.",
      cta: { actionType: "BOOK", path: "/reserve" },
      offer: {
        termsConditions:
          "Dine-in only. Monday to Thursday, 12pm to 4pm. Not valid with other offers.",
      },
      event: {
        title: "Weekday Lunch Set",
        startOffsetDays: 0,
        endOffsetDays: 60,
      },
      photo: 2,
    },
    {
      daysAgo: 25,
      topicType: "EVENT",
      summary:
        "Family brunch every Saturday with a kids' corner, live grill station and unlimited mezze.",
      cta: { actionType: "BOOK", path: "/reserve" },
      event: {
        title: "Saturday Family Brunch",
        startOffsetDays: 2,
        endOffsetDays: 2,
        startTime: "12:00",
        endTime: "16:00",
      },
      photo: 5,
    },
    {
      daysAgo: 38,
      topicType: "STANDARD",
      summary:
        "Our bread comes out of the wood-fired oven every hour from noon. Warm, crusty and on the table as soon as you sit down.",
      photo: 6,
    },
    {
      daysAgo: 53,
      topicType: "STANDARD",
      summary:
        "Garden season is back. Shaded tables, misting fans and the smell of the grill. See you outside.",
      cta: { actionType: "BOOK", path: "/reserve" },
      photo: 4,
    },
    {
      daysAgo: 67,
      topicType: "STANDARD",
      summary:
        "قائمة المشاوي الجديدة متوفرة الآن، لحم ضأن مشوي ببطء وسمك طازج يومياً. ننتظركم.",
      cta: { actionType: "ORDER", path: "/order" },
      photo: 3,
    },
    {
      daysAgo: 84,
      topicType: "STANDARD",
      summary:
        "Hosting a celebration? Our private dining room seats up to 18 with a set menu chosen with our chef.",
      cta: { actionType: "CALL" },
    },
  ],
  suggestion:
    "The grill is fired up for the weekend. Join us in the garden for slow-roasted lamb, fresh mezze and bread straight from the oven. Reserve your table now.",
};
