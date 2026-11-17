// scripts/demo-data/lumiere.ts
// Fictional venue 4: a beauty salon in Dubai Marina.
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

export const lumiere: VenueFixture = {
  slug: "lumiere",
  name: "Lumière Beauty Lounge",
  primaryCategory: { id: "gcid:beauty_salon", displayName: "Beauty salon" },
  additionalCategories: [
    { id: "gcid:nail_salon", displayName: "Nail salon" },
    { id: "gcid:hair_salon", displayName: "Hair salon" },
    { id: "gcid:eyelash_salon", displayName: "Eyelash salon" },
  ],
  addressLines: ["Shop 6, Marina Walk Residences", "Dubai Marina"],
  latitude: 25.07986,
  longitude: 55.13961,
  phone: "+971 4 555 0104",
  website: "https://lumiere.nnh.ae",
  description:
    "Lumière Beauty Lounge is a calm, light-filled salon on Dubai Marina, offering hair styling and colour, gel and BIAB nails, lash extensions, brows and bridal makeup. Our stylists trained in Paris, London and Manila and use vegan, cruelty-free products. Private suite for brides and groups, complimentary Arabic coffee, and online booking with reminders by WhatsApp.",
  hours: DAYS.map((day) => ({
    openDay: day,
    openTime: { hours: 10 },
    closeDay: day,
    closeTime: { hours: 22 },
  })),
  socials: {
    instagram: "https://www.instagram.com/lumiere.beautylounge.marina",
    facebook: "https://www.facebook.com/lumiere.beautylounge.marina",
    tiktok: "https://www.tiktok.com/@lumiere.beautylounge.marina",
    whatsapp: "https://wa.me/97145550104",
  },
  attributes: [
    {
      name: "attributes/accepts_reservations",
      valueType: "BOOL",
      values: [true],
    },
    {
      name: "attributes/url_appointment",
      valueType: "URL",
      uriValues: [{ uri: "https://lumiere.nnh.ae/book" }],
    },
    { name: "attributes/wi_fi", valueType: "ENUM", values: ["free_wi_fi"] },
    { name: "attributes/has_restroom", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_credit_card", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_debit_card", valueType: "BOOL", values: [true] },
    {
      name: "attributes/has_wheelchair_accessible_entrance",
      valueType: "BOOL",
      values: [true],
    },
  ],
  galleryCategories: [
    "INTERIOR",
    "AT_WORK",
    "AT_WORK",
    "INTERIOR",
    "TEAMS",
    "ADDITIONAL",
  ],
  reviews: {
    count: 70,
    targetAverage: 4.7,
    aspects: ["service", "staff", "result", "cleanliness", "value"],
    issues: ["waiting_time", "result_quality", "pricing", "booking"],
    en: {
      positive: {
        openers: [
          "Absolutely love this salon.",
          "Best nail place in the Marina.",
          "Finally found my hair stylist in Dubai.",
          "Such a relaxing experience.",
          "Perfect bridal makeup.",
          "Super professional team.",
        ],
        details: [
          "My BIAB nails lasted almost four weeks without a chip.",
          "Grace did my balayage and it looks so natural.",
          "Lash extensions are light and fluffy, exactly what I asked for.",
          "The salon is spotless and smells amazing.",
          "They offered Arabic coffee while I waited.",
          "Booking online was easy and I got a WhatsApp reminder.",
          "Brow lamination came out perfect.",
          "They took time to understand what I wanted before starting.",
        ],
        closers: [
          "Already booked my next appointment.",
          "Highly recommend.",
          "Thank you ladies!",
          "Worth every dirham.",
        ],
      },
      neutral: {
        openers: [
          "Nice salon, a bit pricey.",
          "Good result but I had to wait.",
        ],
        details: [
          "My appointment started 20 minutes late.",
          "Gel colour was lovely but one nail chipped after a week.",
          "Prices went up since my last visit.",
        ],
        closers: ["Will probably return.", "Okay overall."],
      },
      negative: {
        openers: ["Not happy with my visit."],
        details: [
          "My colour came out much darker than we agreed and they wouldn't fix it for free.",
          "They double booked my slot and I waited 40 minutes.",
        ],
        closers: ["Very disappointed."],
      },
    },
    ar: {
      positive: {
        openers: ["صالون رائع وخدمة راقية.", "أفضل صالون في المارينا."],
        details: [
          "الأظافر طلعت مرتبة جداً وثبتت أسابيع.",
          "المكان نظيف والموظفات لطيفات.",
          "مكياج العروس كان خيالي.",
          "قدموا لي قهوة عربية وأنا أنتظر.",
        ],
        closers: ["أنصح فيه بقوة.", "حجزت موعدي القادم."],
      },
      neutral: {
        openers: ["الخدمة حلوة بس الأسعار مرتفعة."],
        details: ["الموعد تأخر ربع ساعة."],
        closers: ["تجربة مقبولة."],
      },
      negative: {
        openers: ["ما عجبتني التجربة."],
        details: ["اللون طلع غير اللي اتفقنا عليه."],
        closers: ["للأسف."],
      },
    },
    featured: [
      {
        rating: 5,
        lang: "en",
        daysAgo: 0.8,
        text: "Had my bridal trial with Leah and I cried happy tears. She listened to every detail and the makeup lasted all night. Booking the whole bridal party here!",
      },
      {
        rating: 2,
        lang: "en",
        daysAgo: 2.2,
        text: "Arrived on time but my appointment started 40 minutes late because they double booked. The nails are fine but nobody apologised properly.",
      },
      {
        rating: 5,
        lang: "ar",
        daysAgo: 3.4,
        text: "خدمة ممتازة وصالون نظيف، الرموش طلعت طبيعية وخفيفة. شكراً لكم.",
      },
      { rating: 5, lang: "en", daysAgo: 4.8, text: null },
      {
        rating: 1,
        lang: "en",
        daysAgo: 6.3,
        text: "Asked for a soft caramel balayage and left with dark orange tones. They offered a discount on a correction instead of fixing their mistake.",
      },
      {
        rating: 5,
        lang: "en",
        daysAgo: 8.1,
        text: "BIAB nails still perfect after three weeks. Quick, clean and friendly.",
      },
    ],
    replies: {
      en: {
        positive: [
          "Thank you {name}! We can't wait to see you again.",
          "{name}, this made our day. Thank you for trusting us!",
          "Thanks so much, {name}. Your stylist will be delighted to read this.",
        ],
        neutral: [
          "Thank you for the feedback, {name}. We've changed our booking system so appointments start on time.",
          "Thanks {name}. Please pop back in and we'll fix that nail for free.",
        ],
        negative: [
          "{name}, we're very sorry. Please call us on +971 4 555 0104 so our salon manager can arrange a free correction.",
          "We apologise, {name}. Double bookings shouldn't happen and we'd like to make it up to you. Please message us on WhatsApp.",
        ],
      },
      ar: {
        positive: [
          "شكراً {name}، سعداء بزيارتك وننتظرك مرة ثانية.",
          "نشكرك {name} على ثقتك فينا.",
        ],
        neutral: ["شكراً {name} على ملاحظتك، نعمل على الالتزام بالمواعيد."],
        negative: ["نعتذر منك {name}، تواصلي معنا لترتيب تصحيح مجاني."],
      },
    },
  },
  posts: [
    {
      daysAgo: 21,
      topicType: "OFFER",
      summary:
        "Bridal season is here: book your bridal trial and get a complimentary lash lift for the bride.",
      cta: { actionType: "BOOK", path: "/book" },
      offer: {
        termsConditions:
          "With any bridal makeup package booked by 31 December. One per bride.",
      },
      event: {
        title: "Bridal Trial Offer",
        startOffsetDays: 0,
        endOffsetDays: 60,
      },
      photo: 2,
    },
    {
      daysAgo: 34,
      topicType: "STANDARD",
      summary:
        "New in the salon: BIAB nails with a strengthening base that lasts up to four weeks. Book with any of our nail artists.",
      cta: { actionType: "BOOK", path: "/book" },
      photo: 3,
    },
    {
      daysAgo: 49,
      topicType: "STANDARD",
      summary:
        "Meet Grace, our colour specialist trained in London. Balayage, gloss and colour correction by appointment.",
      cta: { actionType: "BOOK", path: "/book" },
      photo: 5,
    },
    {
      daysAgo: 63,
      topicType: "EVENT",
      summary:
        "Girls' night in the salon: mini manicures, mocktails and a lash styling demo.",
      cta: { actionType: "SIGN_UP", path: "/events" },
      event: {
        title: "Girls' Night at Lumière",
        startOffsetDays: 6,
        endOffsetDays: 6,
        startTime: "19:00",
        endTime: "21:30",
      },
      photo: 1,
    },
    {
      daysAgo: 77,
      topicType: "STANDARD",
      summary:
        "باقات العرائس متوفرة الآن، مكياج وتسريحة في جناح خاص لك ولصديقاتك.",
      cta: { actionType: "CALL" },
      photo: 6,
    },
    {
      daysAgo: 88,
      topicType: "STANDARD",
      summary:
        "All our products are vegan and cruelty-free. Ask us about the brands we use.",
    },
  ],
  suggestion:
    "Refresh your look before the weekend. BIAB nails, brow lamination and lash lifts are available this week at Lumière on Dubai Marina. Book online in seconds.",
};
