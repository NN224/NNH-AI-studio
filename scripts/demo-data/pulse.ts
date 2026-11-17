// scripts/demo-data/pulse.ts
// Fictional venue 5: a fitness studio in Jumeirah Lake Towers.
import type { HoursPeriod, VenueFixture } from "./types";

const WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
const WEEKEND = ["SATURDAY", "SUNDAY"];

const hours: HoursPeriod[] = [
  ...WEEKDAYS.map((day) => ({
    openDay: day,
    openTime: { hours: 6 },
    closeDay: day,
    closeTime: { hours: 22 },
  })),
  ...WEEKEND.map((day) => ({
    openDay: day,
    openTime: { hours: 8 },
    closeDay: day,
    closeTime: { hours: 20 },
  })),
];

export const pulse: VenueFixture = {
  slug: "pulse",
  name: "Pulse Fitness Studio",
  primaryCategory: { id: "gcid:gym", displayName: "Gym" },
  additionalCategories: [
    { id: "gcid:personal_trainer", displayName: "Personal trainer" },
    { id: "gcid:pilates_studio", displayName: "Pilates studio" },
  ],
  addressLines: ["Unit G04, Cluster T, Lake Terrace", "Jumeirah Lake Towers"],
  latitude: 25.07012,
  longitude: 55.14197,
  phone: "+971 4 555 0105",
  website: "https://pulse.nnh.ae",
  description:
    "Pulse is a boutique fitness studio in JLT with small-group HIIT, strength, reformer Pilates and spin classes, plus one-to-one personal training. Every class is capped at 14 people so coaches can correct your form. Showers, lockers and towels included, and a recovery corner with foam rollers and massage guns. Try your first class free and book through our app.",
  hours,
  socials: {
    instagram: "https://www.instagram.com/pulsefitness.jlt",
    facebook: "https://www.facebook.com/pulsefitness.jlt",
    tiktok: "https://www.tiktok.com/@pulsefitness.jlt",
    whatsapp: "https://wa.me/97145550105",
  },
  attributes: [
    { name: "attributes/has_lockers", valueType: "BOOL", values: [true] },
    { name: "attributes/has_showers", valueType: "BOOL", values: [true] },
    { name: "attributes/wi_fi", valueType: "ENUM", values: ["free_wi_fi"] },
    { name: "attributes/has_restroom", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_credit_card", valueType: "BOOL", values: [true] },
    { name: "attributes/pay_mobile_nfc", valueType: "BOOL", values: [true] },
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
    "TEAMS",
    "INTERIOR",
    "EXTERIOR",
  ],
  reviews: {
    count: 55,
    targetAverage: 4.3,
    aspects: ["coaches", "classes", "facilities", "cleanliness", "value"],
    issues: ["booking", "crowding", "pricing", "equipment"],
    en: {
      positive: {
        openers: [
          "Best studio in JLT.",
          "Great coaches and a friendly community.",
          "I've tried a lot of gyms in Dubai and this is the one I stuck with.",
          "Tough classes in the best way.",
          "Really enjoying my membership.",
        ],
        details: [
          "Coach Ryan corrects your form in every HIIT class.",
          "Reformer Pilates on Saturday morning is my favourite hour of the week.",
          "Classes are small so you never wait for equipment.",
          "Showers are clean and towels are included.",
          "Booking through the app is quick.",
          "The 6am spin class gets me going for the whole day.",
          "Down 6 kg in three months with their strength programme.",
        ],
        closers: [
          "Highly recommend.",
          "See you in class!",
          "Worth it.",
          "Thank you Pulse team.",
        ],
      },
      neutral: {
        openers: [
          "Good classes, hard to book.",
          "Decent studio, pricey membership.",
        ],
        details: [
          "Evening classes are full days in advance.",
          "Changing room gets crowded after the 7pm class.",
          "Some spin bikes need maintenance.",
        ],
        closers: ["Still going for now.", "Okay overall."],
      },
      negative: {
        openers: ["Frustrating experience with membership."],
        details: [
          "They charged my card after I cancelled and it took weeks to get a refund.",
          "Class was cancelled with 10 minutes notice and I'd already driven over.",
        ],
        closers: ["Not impressed."],
      },
    },
    ar: {
      positive: {
        openers: ["أفضل نادي في أبراج بحيرات جميرا.", "مدربين محترفين."],
        details: [
          "الحصص صغيرة والمدرب يتابع كل شخص.",
          "المكان نظيف والخدمات ممتازة.",
          "حصص البيلاتس رائعة.",
        ],
        closers: ["أنصح فيه.", "مستمر معهم إن شاء الله."],
      },
      neutral: {
        openers: ["الحصص حلوة بس الحجز صعب."],
        details: ["حصص المساء دايماً ممتلئة."],
        closers: ["تجربة مقبولة."],
      },
      negative: {
        openers: ["تجربة سيئة مع الاشتراك."],
        details: ["خصموا المبلغ بعد ما ألغيت الاشتراك."],
        closers: ["ما أنصح فيه."],
      },
    },
    featured: [
      {
        rating: 5,
        lang: "en",
        daysAgo: 1.1,
        text: "Joined three months ago and I'm the strongest I've ever been. Coach Ryan's strength block is brilliant and the small groups mean you actually get coached.",
      },
      {
        rating: 1,
        lang: "en",
        daysAgo: 2.6,
        text: "I cancelled my membership by email as instructed and was still charged the following month. Three weeks later I'm still waiting for the refund.",
      },
      {
        rating: 4,
        lang: "ar",
        daysAgo: 4.0,
        text: "المدربين ممتازين والحصص قوية، بس حجز حصص المساء صعب شوي.",
      },
      {
        rating: 2,
        lang: "en",
        daysAgo: 5.7,
        text: "The 7pm class was cancelled ten minutes before it started and I'd already driven from Marina. A message an hour earlier would have helped.",
      },
      { rating: 5, lang: "en", daysAgo: 7.2, text: null },
      {
        rating: 5,
        lang: "en",
        daysAgo: 9.4,
        text: "Saturday reformer Pilates is the best class in Dubai. Clean studio, great music.",
      },
      {
        rating: 4,
        lang: "en",
        daysAgo: 11.3,
        text: "Good coaching, clean showers. Evening classes fill up fast so book early.",
      },
    ],
    replies: {
      en: {
        positive: [
          "Thank you {name}! Keep up the great work, see you in class.",
          "{name}, love hearing this. The coaches will be proud!",
          "Thanks {name}! Bring a friend for a free trial class anytime.",
        ],
        neutral: [
          "Thanks for the feedback, {name}. We've added two more evening classes from next week.",
          "Thank you {name}. The spin bikes are being serviced this week.",
        ],
        negative: [
          "{name}, we're sorry. Please email hello@pulse.nnh.ae with your member number and we'll process your refund today.",
          "Apologies, {name}. Last-minute cancellations shouldn't happen; we've credited a free class to your account.",
        ],
      },
      ar: {
        positive: [
          "شكراً {name}، استمر وننتظرك في الحصة القادمة.",
          "نشكرك {name} على كلامك.",
        ],
        neutral: ["شكراً {name}، أضفنا حصص مسائية جديدة."],
        negative: ["نعتذر منك {name}، راسلنا وسنعالج طلب الاسترداد فوراً."],
      },
    },
  },
  posts: [
    {
      daysAgo: 23,
      topicType: "OFFER",
      summary:
        "Bring a friend week: every member can bring a friend to any class for free.",
      cta: { actionType: "SIGN_UP", path: "/trial" },
      offer: {
        termsConditions:
          "One guest per member per day. Booking through the app required.",
      },
      event: {
        title: "Bring a Friend Week",
        startOffsetDays: 0,
        endOffsetDays: 7,
      },
      photo: 4,
    },
    {
      daysAgo: 31,
      topicType: "STANDARD",
      summary:
        "New class: Strength Foundations, a 45-minute session for anyone new to lifting. Small groups, coach-led, every Monday and Wednesday at 7pm.",
      cta: { actionType: "BOOK", path: "/classes" },
      photo: 2,
    },
    {
      daysAgo: 46,
      topicType: "EVENT",
      summary:
        "Community run along the JLT lakes, followed by a stretch session and coffee at the studio.",
      cta: { actionType: "SIGN_UP", path: "/events" },
      event: {
        title: "JLT Community Run",
        startOffsetDays: 4,
        endOffsetDays: 4,
        startTime: "07:00",
        endTime: "08:30",
      },
      photo: 6,
    },
    {
      daysAgo: 60,
      topicType: "STANDARD",
      summary:
        "Reformer Pilates now runs seven days a week. Book your spot in the app.",
      cta: { actionType: "BOOK", path: "/classes" },
      photo: 1,
    },
    {
      daysAgo: 74,
      topicType: "STANDARD",
      summary: "حصة تجريبية مجانية لكل عضو جديد، احجز من التطبيق.",
      cta: { actionType: "SIGN_UP", path: "/trial" },
      photo: 3,
    },
    {
      daysAgo: 89,
      topicType: "STANDARD",
      summary:
        "Our recovery corner is open: foam rollers, massage guns and stretching mats free for members.",
      photo: 5,
    },
  ],
  suggestion:
    "New week, new goals. Try a free class at Pulse Fitness Studio in JLT: HIIT, strength, spin or reformer Pilates with coaches who know your name.",
};
