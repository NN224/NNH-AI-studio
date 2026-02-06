// lib/business-dna/extractors.ts
import type { GoogleLocation } from "@/lib/google/api-client";
import type { mybusinessbusinessinformation_v1 } from "googleapis";

type TimePeriod = mybusinessbusinessinformation_v1.Schema$TimePeriod;

type PostalAddress = {
  addressLines?: string[] | null;
  locality?: string | null;
  administrativeArea?: string | null;
  postalCode?: string | null;
  regionCode?: string | null;
};

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

/**
 * Extract business type from Google primary category
 */
export function extractBusinessType(primaryCategory?: string | null): string {
  if (!hasValue(primaryCategory)) return "business";

  const categoryLower = primaryCategory.toLowerCase();

  // Mapping of category keywords to business types
  // Order matters - more specific matches should come first
  const categoryPatterns: Array<{ keywords: string[]; type: string }> = [
    // Nightlife (check specific nightclub keywords first)
    {
      keywords: [
        "night club",
        "nightclub",
        "night_club",
        "dance club",
        "disco",
      ],
      type: "nightclub",
    },
    {
      keywords: ["bar", "pub", "tavern"],
      type: "bar",
    },
    {
      keywords: ["lounge", "cocktail bar"],
      type: "lounge",
    },

    // Hospitality & Food
    {
      keywords: ["restaurant", "eatery", "dining"],
      type: "restaurant",
    },
    {
      keywords: ["cafe", "coffee", "coffeehouse"],
      type: "cafe",
    },
    {
      keywords: ["hotel", "resort", "inn"],
      type: "hotel",
    },

    // Healthcare & Aesthetics (Expanded for precise clinic matching)
    {
      keywords: ["dentist", "dental", "orthodontist"],
      type: "dental_clinic",
    },
    {
      keywords: [
        "dermatology",
        "skin clinic",
        "laser clinic",
        "aesthetic",
        "aesthetics",
      ],
      type: "aesthetic_clinic",
    },
    {
      keywords: ["plastic surgery", "cosmetic surgery", "surgeon"],
      type: "plastic_surgery",
    },
    {
      keywords: ["clinic", "hospital", "doctor", "medical", "pharmacy"],
      type: "medical_general",
    },

    // Beauty & Wellness
    {
      keywords: ["spa", "wellness"],
      type: "spa",
    },
    {
      keywords: ["beauty salon", "beauty_salon", "hair salon", "salon"],
      type: "beauty_salon",
    },
    {
      keywords: ["gym", "fitness", "health club"],
      type: "fitness",
    },

    // Retail
    {
      keywords: ["store", "shop", "boutique", "retail", "clothing"],
      type: "retail",
    },

    // Services
    {
      keywords: ["lawyer", "attorney", "accountant", "consultant", "law firm"],
      type: "professional_services",
    },

    // Entertainment
    {
      keywords: [
        "cinema",
        "theater",
        "theatre",
        "museum",
        "live music",
        "entertainment",
      ],
      type: "entertainment",
    },
  ];

  // Check for keyword matches
  for (const pattern of categoryPatterns) {
    if (pattern.keywords.some((keyword) => categoryLower.includes(keyword))) {
      return pattern.type;
    }
  }

  return "business";
}

/**
 * Extract key services from description using simple keyword matching
 * Also provides default services based on business category
 */
export function extractKeyServices(
  description?: string | null,
  category?: string | null,
): string[] {
  const services: string[] = [];

  if (!hasValue(description) && !hasValue(category)) return [];

  const text = `${description ?? ""} ${category ?? ""}`.toLowerCase();

  // Default services based on business category keywords
  // Each entry maps keywords to default services
  const categoryPatterns: Array<{ keywords: string[]; services: string[] }> = [
    // Nightlife (check "club" keywords first since they're more specific)
    {
      keywords: [
        "night club",
        "nightclub",
        "night_club",
        "dance club",
        "disco",
        "nightlife",
      ],
      services: [
        "VIP Tables & Bottle Service",
        "Live DJ & Music",
        "Dance Floor",
        "Private Events",
      ],
    },
    {
      keywords: ["bar", "pub", "tavern"],
      services: ["Drinks & Cocktails", "Live Music", "Private Events"],
    },
    {
      keywords: ["lounge", "cocktail"],
      services: ["VIP Seating", "Drinks & Cocktails", "Live Entertainment"],
    },

    // Restaurant/Food
    {
      keywords: ["restaurant", "eatery", "dining", "food"],
      services: ["Dine-in", "Reservations", "Takeout"],
    },
    {
      keywords: ["cafe", "coffee", "coffeehouse"],
      services: ["Coffee & Beverages", "Pastries", "Free WiFi"],
    },
    {
      keywords: ["bakery", "pastry"],
      services: ["Fresh Baked Goods", "Custom Orders", "Catering"],
    },

    // Healthcare
    {
      keywords: ["clinic", "medical center"],
      services: ["Appointments", "Consultations", "Emergency Services"],
    },
    {
      keywords: ["hospital"],
      services: ["Emergency Services", "Inpatient Care", "Outpatient Services"],
    },
    {
      keywords: ["dentist", "dental"],
      services: ["Dental Checkups", "Teeth Cleaning", "Cosmetic Dentistry"],
    },
    {
      keywords: ["pharmacy", "drugstore"],
      services: ["Prescriptions", "Health Consultations", "Home Delivery"],
    },

    // Beauty/Wellness
    {
      keywords: ["spa", "wellness center"],
      services: ["Massage", "Facials", "Body Treatments", "Relaxation"],
    },
    {
      keywords: ["beauty salon", "beauty_salon", "hair salon", "salon"],
      services: ["Hair Services", "Nail Services", "Makeup", "Waxing"],
    },
    {
      keywords: ["gym", "fitness", "health club"],
      services: ["Gym Equipment", "Personal Training", "Group Classes"],
    },

    // Retail
    {
      keywords: ["store", "shop", "retail"],
      services: ["Shopping", "Product Catalog", "Customer Service"],
    },
    {
      keywords: ["boutique"],
      services: ["Fashion", "Accessories", "Personal Styling"],
    },

    // Hotel
    {
      keywords: ["hotel", "resort", "inn", "accommodation"],
      services: ["Accommodation", "Room Service", "Concierge", "Amenities"],
    },
  ];

  // First, check for category-based defaults using keyword matching
  for (const pattern of categoryPatterns) {
    if (pattern.keywords.some((keyword) => text.includes(keyword))) {
      services.push(...pattern.services);
      break; // Use first match
    }
  }

  // Then, look for additional keywords in description
  const servicePatterns = [
    // Additional services from description
    {
      keywords: ["vip", "bottle service"],
      service: "VIP Tables & Bottle Service",
    },
    { keywords: ["dj", "live music"], service: "Live DJ & Music" },
    {
      keywords: ["delivery", "takeout", "take-out"],
      service: "Delivery & Takeout",
    },
    { keywords: ["reservation", "booking"], service: "Reservations" },
    { keywords: ["catering"], service: "Catering" },
    { keywords: ["outdoor", "terrace", "patio"], service: "Outdoor Seating" },
    { keywords: ["parking"], service: "Parking Available" },
    { keywords: ["wifi", "wi-fi"], service: "Free WiFi" },
    { keywords: ["24 hour", "24/7"], service: "Open 24/7" },
  ];

  for (const pattern of servicePatterns) {
    if (pattern.keywords.some((keyword) => text.includes(keyword))) {
      if (!services.includes(pattern.service)) {
        services.push(pattern.service);
      }
    }
  }

  // Limit to top 5 services and remove duplicates
  return [...new Set(services)].slice(0, 5);
}

/**
 * Extract SEO keywords from location data
 */
export function extractKeywords(
  locationName: string,
  description?: string | null,
  category?: string | null,
  address?: {
    locality?: string | null;
    administrativeArea?: string | null;
  } | null,
): string[] {
  const keywords: string[] = [];

  // Add location name variations
  if (locationName) {
    keywords.push(locationName.toLowerCase());

    // Extract brand name (first word usually)
    const brandName = locationName.split(/[\s|]/)[0];
    if (brandName && brandName !== locationName) {
      keywords.push(brandName.toLowerCase());
    }
  }

  const categoryLabel = hasValue(category) ? category : "business";

  // Add category
  if (hasValue(category)) {
    keywords.push(category.toLowerCase());

    // Add variations
    const categoryWords = category.toLowerCase().split(/[\s_]/);
    keywords.push(...categoryWords.filter((w) => w.length > 3));
  }

  // Add location
  const locality = address?.locality;
  if (hasValue(locality)) {
    keywords.push(locality.toLowerCase());
    keywords.push(`${categoryLabel} ${locality}`.toLowerCase());
  }

  const administrativeArea = address?.administrativeArea;
  if (hasValue(administrativeArea)) {
    keywords.push(administrativeArea.toLowerCase());
  }

  // Extract important words from description
  if (hasValue(description)) {
    const importantWords = description
      .toLowerCase()
      .split(/\s+/)
      .filter(
        (word) =>
          word.length > 5 &&
          ![
            "the",
            "and",
            "for",
            "with",
            "from",
            "that",
            "this",
            "your",
            "our",
          ].includes(word),
      )
      .slice(0, 5);

    keywords.push(...importantWords);
  }

  // Remove duplicates and limit
  return [...new Set(keywords)].slice(0, 10);
}

/**
 * Infer appropriate voice tone based on business type and description
 */
export function inferVoiceTone(
  businessType: string,
  description?: string | null,
): "formal" | "casual" | "friendly" | "witty" | "empathetic" {
  const descLower = (description ?? "").toLowerCase();

  // Professional/Formal businesses
  if (
    [
      "medical_general",
      "professional_services",
      "lawyer",
      "accountant",
    ].includes(businessType)
  ) {
    return "empathetic";
  }

  // Healthcare & Aesthetics (specialized tones)
  if (businessType === "plastic_surgery") {
    return "formal"; // جراح تجميل = وقار واحترافية
  }
  if (businessType === "aesthetic_clinic") {
    return "empathetic"; // عيادة تجميل = تفهم ودعم نفسي
  }
  if (businessType === "dental_clinic") {
    return "friendly"; // أسنان = كسر حاجز الخوف
  }

  // Casual/Fun businesses
  if (["nightclub", "bar", "lounge", "entertainment"].includes(businessType)) {
    // Check for luxury indicators
    if (
      descLower.includes("luxury") ||
      descLower.includes("exclusive") ||
      descLower.includes("vip")
    ) {
      return "formal";
    }
    return "witty";
  }

  // Wellness/Beauty
  if (["spa", "beauty_salon", "fitness"].includes(businessType)) {
    return "friendly";
  }

  // Default: friendly
  return "friendly";
}

/**
 * Determine if emojis should be used based on business type
 */
export function shouldUseEmojis(businessType: string): boolean {
  // جراحة التجميل والطب العام = لا إيموجي (احترافية عالية)
  // عيادات الأسنان والتجميل = إيموجي خفيف مسموح
  const noEmojiTypes = [
    "medical_general",
    "plastic_surgery",
    "professional_services",
    "lawyer",
    "accountant",
  ];
  return !noEmojiTypes.includes(businessType);
}

/**
 * Map business types to FAQ template keys
 * This allows similar businesses to share templates
 */
const BUSINESS_TYPE_TO_TEMPLATE: Record<string, string> = {
  // Nightlife
  nightclub: "nightclub",
  bar: "nightclub",
  lounge: "nightclub",
  pub: "nightclub",

  // Food & Beverage
  restaurant: "restaurant",
  cafe: "restaurant",
  bakery: "restaurant",

  // Hospitality
  hotel: "hotel",
  resort: "hotel",
  inn: "hotel",

  // Beauty & Wellness
  beauty_salon: "salon",
  salon: "salon",
  spa: "salon",

  // Fitness
  fitness: "gym",
  gym: "gym",

  // Healthcare & Aesthetics (Specialized templates)
  dental_clinic: "dental",
  aesthetic_clinic: "aesthetic",
  plastic_surgery: "plastic_surgery",
  medical_general: "clinic",
  clinic: "clinic",
  hospital: "clinic",

  // Entertainment
  entertainment: "nightclub",

  // Retail & Services
  retail: "retail",
  professional_services: "professional",
};

/**
 * Comprehensive FAQ Templates by Business Category
 */
const FAQ_TEMPLATES: Record<
  string,
  Array<{ question: string; answer: string; category: string }>
> = {
  restaurant: [
    {
      question: "Do you offer delivery?",
      answer:
        "Yes, we offer delivery. You can order through our website or delivery apps.",
      category: "services",
    },
    {
      question: "Do you offer takeaway?",
      answer: "Yes, takeaway orders are available.",
      category: "services",
    },
    {
      question: "Can I make a reservation?",
      answer:
        "Yes, you can make a reservation by calling us or visiting our website.",
      category: "booking",
    },
    {
      question: "Do you cater for events?",
      answer:
        "Yes, we offer catering services for events. Please contact us for details.",
      category: "services",
    },
    {
      question: "Do you have vegetarian options?",
      answer:
        "Yes, we offer vegetarian dishes. Please check our menu or ask our staff.",
      category: "menu",
    },
    {
      question: "Do you have vegan options?",
      answer: "Yes, we have vegan-friendly options available.",
      category: "menu",
    },
    {
      question: "Do you have halal food?",
      answer: "Please contact us to confirm halal options.",
      category: "menu",
    },
    {
      question: "Do you have kids menu?",
      answer: "Yes, we have a special menu for children.",
      category: "menu",
    },
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "Do you have WiFi?",
      answer: "Yes, we offer free WiFi for our guests.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and digital payments.",
      category: "payment",
    },
  ],
  hotel: [
    {
      question: "What are your check-in and check-out times?",
      answer: "Check-in is at 3:00 PM and check-out is at 12:00 PM.",
      category: "booking",
    },
    {
      question: "Can I do early check-in?",
      answer:
        "Early check-in is subject to availability. Please contact us in advance.",
      category: "booking",
    },
    {
      question: "Do you have free WiFi?",
      answer: "Yes, we offer complimentary WiFi for all guests.",
      category: "amenities",
    },
    {
      question: "Is breakfast included?",
      answer:
        "Breakfast options vary by room type. Please check your booking details.",
      category: "amenities",
    },
    {
      question: "Do you have a swimming pool?",
      answer: "Please contact us for information about our pool facilities.",
      category: "amenities",
    },
    {
      question: "Do you have parking?",
      answer: "Yes, we offer parking facilities. Please contact us for rates.",
      category: "facilities",
    },
    {
      question: "Do you allow pets?",
      answer: "Please contact us to confirm our pet policy.",
      category: "policies",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and bank transfers.",
      category: "payment",
    },
  ],
  salon: [
    {
      question: "Do I need an appointment?",
      answer: "We recommend booking an appointment to ensure availability.",
      category: "booking",
    },
    {
      question: "How do I book an appointment?",
      answer:
        "You can book by calling us, through our website, or via WhatsApp.",
      category: "booking",
    },
    {
      question: "Do you accept walk-ins?",
      answer: "Walk-ins are welcome based on availability.",
      category: "booking",
    },
    {
      question: "Do you do hair coloring?",
      answer: "Yes, we offer a full range of hair coloring services.",
      category: "services",
    },
    {
      question: "Do you do bridal makeup?",
      answer: "Yes, we offer bridal packages. Please book in advance.",
      category: "services",
    },
    {
      question: "What are your prices?",
      answer: "Please contact us or visit our website for our price list.",
      category: "pricing",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and digital payments.",
      category: "payment",
    },
  ],
  gym: [
    {
      question: "What membership plans do you offer?",
      answer:
        "We offer daily, monthly, and annual memberships. Contact us for details.",
      category: "membership",
    },
    {
      question: "Can I get a free trial?",
      answer: "Yes, we offer trial sessions. Please contact us to book.",
      category: "membership",
    },
    {
      question: "Do you offer personal training?",
      answer: "Yes, we have certified personal trainers available.",
      category: "services",
    },
    {
      question: "Do you have group classes?",
      answer: "Yes, we offer various group fitness classes.",
      category: "services",
    },
    {
      question: "Do you have locker rooms?",
      answer: "Yes, we have locker rooms with showers.",
      category: "facilities",
    },
    {
      question: "Is there an age limit?",
      answer: "Members must be 16+ or accompanied by an adult.",
      category: "policies",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and bank transfers.",
      category: "payment",
    },
  ],
  clinic: [
    {
      question: "How do I book an appointment?",
      answer: "You can book by calling us or through our website.",
      category: "booking",
    },
    {
      question: "Can I walk in without appointment?",
      answer:
        "We recommend booking an appointment. Walk-ins are accepted based on availability.",
      category: "booking",
    },
    {
      question: "Do you accept insurance?",
      answer:
        "We accept various insurance providers. Please contact us to verify.",
      category: "insurance",
    },
    {
      question: "Do you offer emergency services?",
      answer: "Please contact us directly for emergency inquiries.",
      category: "emergency",
    },
    {
      question: "Is the clinic wheelchair accessible?",
      answer: "Yes, our clinic is wheelchair accessible.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and insurance.",
      category: "payment",
    },
  ],
  // Dental Clinic - أسئلة متخصصة لعيادات الأسنان
  dental: [
    {
      question: "How do I book an appointment?",
      answer:
        "You can book by calling us, through our website, or via WhatsApp.",
      category: "booking",
    },
    {
      question: "Do you offer teeth whitening?",
      answer:
        "Yes, we offer professional teeth whitening services. Book a consultation to discuss options.",
      category: "services",
    },
    {
      question: "Do you do dental implants?",
      answer:
        "Yes, we provide dental implant services. A consultation is required to assess suitability.",
      category: "services",
    },
    {
      question: "Is the treatment painful?",
      answer:
        "We use modern anesthesia techniques to ensure your comfort during all procedures.",
      category: "comfort",
    },
    {
      question: "Do you accept dental insurance?",
      answer:
        "We accept various dental insurance providers. Please contact us to verify your coverage.",
      category: "insurance",
    },
    {
      question: "Do you treat children?",
      answer: "Yes, we welcome patients of all ages including children.",
      category: "services",
    },
    {
      question: "What if I have a dental emergency?",
      answer:
        "Contact us immediately for dental emergencies. We prioritize urgent cases.",
      category: "emergency",
    },
    {
      question: "Do you offer payment plans?",
      answer:
        "Yes, we offer flexible payment plans for major treatments. Ask our team for details.",
      category: "payment",
    },
  ],
  // Aesthetic Clinic - أسئلة متخصصة لعيادات التجميل
  aesthetic: [
    {
      question: "How do I book a consultation?",
      answer:
        "Book your free consultation by calling us or through our website.",
      category: "booking",
    },
    {
      question: "Do you offer Botox treatments?",
      answer:
        "Yes, we offer Botox and other injectable treatments. A consultation is required first.",
      category: "services",
    },
    {
      question: "Do you do laser treatments?",
      answer:
        "Yes, we offer various laser treatments including hair removal, skin rejuvenation, and more.",
      category: "services",
    },
    {
      question: "Is there any downtime after treatments?",
      answer:
        "Downtime varies by treatment. Our specialists will explain what to expect during your consultation.",
      category: "aftercare",
    },
    {
      question: "Are the results permanent?",
      answer:
        "Results vary by treatment type. Our specialists will discuss expected duration during consultation.",
      category: "results",
    },
    {
      question: "Do you offer package deals?",
      answer:
        "Yes, we offer treatment packages at special rates. Ask about our current offers.",
      category: "pricing",
    },
    {
      question: "Is the consultation free?",
      answer: "Initial consultations are complimentary. Book yours today!",
      category: "booking",
    },
    {
      question: "What payment methods do you accept?",
      answer:
        "We accept cash, credit cards, and offer payment plans for packages.",
      category: "payment",
    },
  ],
  // Plastic Surgery - أسئلة متخصصة لجراحة التجميل
  plastic_surgery: [
    {
      question: "How do I schedule a consultation?",
      answer: "Contact us to schedule a private consultation with our surgeon.",
      category: "booking",
    },
    {
      question: "What procedures do you offer?",
      answer:
        "We offer a full range of cosmetic procedures. Please visit our website or contact us for details.",
      category: "services",
    },
    {
      question: "What are the surgeon's qualifications?",
      answer:
        "Our surgeons are board-certified with extensive experience. View credentials on our website.",
      category: "credentials",
    },
    {
      question: "What is the recovery time?",
      answer:
        "Recovery varies by procedure. This will be discussed in detail during your consultation.",
      category: "recovery",
    },
    {
      question: "Is there a consultation fee?",
      answer:
        "Yes, a consultation fee applies which may be credited toward your procedure.",
      category: "pricing",
    },
    {
      question: "Do you offer financing options?",
      answer:
        "Yes, we partner with medical financing providers. Ask our coordinator for details.",
      category: "payment",
    },
    {
      question: "Are results guaranteed?",
      answer:
        "While we strive for optimal outcomes, individual results vary. Realistic expectations are discussed during consultation.",
      category: "expectations",
    },
    {
      question: "What aftercare is provided?",
      answer:
        "Comprehensive post-operative care is included. Follow-up appointments are scheduled as needed.",
      category: "aftercare",
    },
  ],
  nightclub: [
    {
      question: "What is the dress code?",
      answer: "Smart casual attire is required. No sportswear or sandals.",
      category: "policies",
    },
    {
      question: "What is the age requirement?",
      answer: "Guests must be 21+ with valid ID.",
      category: "policies",
    },
    {
      question: "Do you have a guest list?",
      answer:
        "Yes, contact us or check our social media for guest list registration.",
      category: "policies",
    },
    {
      question: "Can I book a VIP table?",
      answer: "Yes, VIP table reservations are available. Please contact us.",
      category: "booking",
    },
    {
      question: "Is there an entry fee?",
      answer:
        "Entry fees vary by night and events. Please check our social media.",
      category: "pricing",
    },
    {
      question: "Do you have bottle service?",
      answer: "Yes, we offer premium bottle service for VIP tables.",
      category: "services",
    },
    {
      question: "What music do you play?",
      answer:
        "We feature various genres including house, hip-hop, and Arabic music.",
      category: "entertainment",
    },
    {
      question: "Do you have live DJs?",
      answer: "Yes, we feature resident and guest DJs.",
      category: "entertainment",
    },
    {
      question: "Do you have parking?",
      answer: "Valet parking is available.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash and credit cards.",
      category: "payment",
    },
  ],
  retail: [
    {
      question: "What are your store hours?",
      answer: "Please check our opening hours or contact us.",
      category: "hours",
    },
    {
      question: "Do you offer online shopping?",
      answer:
        "Please visit our website or contact us for online shopping options.",
      category: "services",
    },
    {
      question: "Do you have a return policy?",
      answer: "Yes, returns are accepted within 14 days with receipt.",
      category: "policies",
    },
    {
      question: "Do you offer gift wrapping?",
      answer: "Please contact us about gift wrapping services.",
      category: "services",
    },
    {
      question: "Do you have a loyalty program?",
      answer: "Please ask our staff about our loyalty rewards program.",
      category: "services",
    },
    {
      question: "Do you offer delivery?",
      answer: "Please contact us for delivery options.",
      category: "services",
    },
    {
      question: "Can I place a special order?",
      answer:
        "Yes, special orders are available. Please contact us for details.",
      category: "services",
    },
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and digital payments.",
      category: "payment",
    },
    {
      question: "Do you have gift cards?",
      answer: "Yes, gift cards are available for purchase.",
      category: "services",
    },
  ],
  professional: [
    {
      question: "How do I schedule a consultation?",
      answer:
        "You can schedule a consultation by calling us or through our website.",
      category: "booking",
    },
    {
      question: "What services do you offer?",
      answer:
        "Please contact us or visit our website for a full list of our services.",
      category: "services",
    },
    {
      question: "What are your fees?",
      answer:
        "Fees vary based on services required. Please contact us for a consultation.",
      category: "pricing",
    },
    {
      question: "Do you offer free consultations?",
      answer: "Please contact us to inquire about consultation options.",
      category: "booking",
    },
    {
      question: "What are your qualifications?",
      answer:
        "Our team is fully qualified and certified. Please visit our website for details.",
      category: "about",
    },
    {
      question: "Do you handle cases remotely?",
      answer: "Please contact us to discuss remote service options.",
      category: "services",
    },
    {
      question: "What documents should I bring?",
      answer:
        "Please contact us before your appointment for document requirements.",
      category: "booking",
    },
    {
      question: "How long does the process take?",
      answer: "Timelines vary. We'll discuss this during your consultation.",
      category: "services",
    },
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer:
        "We accept various payment methods. Please contact us for details.",
      category: "payment",
    },
  ],
  default: [
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash and credit cards.",
      category: "payment",
    },
    {
      question: "How do I make a booking?",
      answer: "You can contact us by phone or through our website.",
      category: "booking",
    },
    {
      question: "Do you offer any discounts?",
      answer:
        "Please contact us or follow our social media for current offers.",
      category: "pricing",
    },
    {
      question: "Is the location wheelchair accessible?",
      answer: "Please contact us for accessibility information.",
      category: "facilities",
    },
    {
      question: "Do you have WiFi?",
      answer: "Please contact us for WiFi availability.",
      category: "facilities",
    },
    {
      question: "Can I cancel my booking?",
      answer: "Please contact us regarding our cancellation policy.",
      category: "policies",
    },
    {
      question: "Do you offer gift cards?",
      answer: "Please contact us about gift card availability.",
      category: "services",
    },
    {
      question: "Do you have a loyalty program?",
      answer: "Please ask our staff about loyalty rewards.",
      category: "services",
    },
    {
      question: "Can I leave a review?",
      answer:
        "Yes! We'd love to hear your feedback on Google or our social media.",
      category: "feedback",
    },
    {
      question: "Do you cater for special events?",
      answer: "Please contact us to discuss special event arrangements.",
      category: "services",
    },
    {
      question: "What safety measures do you have?",
      answer: "We follow all required safety and hygiene standards.",
      category: "policies",
    },
  ],
};

/**
 * Create initial knowledge base entries from Google location data
 * Now includes comprehensive FAQ templates based on business type
 */
export function createInitialKnowledgeBase(
  googleData: GoogleLocation,
): Array<{ question: string; answer: string; category: string }> {
  const entries: Array<{ question: string; answer: string; category: string }> =
    [];

  // Prepare auto-fill values
  const hoursAnswer = googleData.regularHours?.periods
    ? formatBusinessHours(googleData.regularHours.periods)
    : "Please contact us for our opening hours.";

  const addressAnswer = googleData.storefrontAddress
    ? formatAddress(googleData.storefrontAddress)
    : "Please contact us for our address.";

  const phoneAnswer = hasValue(googleData.phoneNumbers?.primaryPhone)
    ? googleData.phoneNumbers?.primaryPhone
    : "Please visit our website for contact information.";

  const websiteAnswer = hasValue(googleData.websiteUri)
    ? `Yes, visit us at ${googleData.websiteUri}`
    : "Please contact us for our website information.";

  // Normalize category name: replace underscores with spaces and capitalize words
  const primaryCategoryName = googleData.categories?.primaryCategory?.displayName;
  const rawCategoryName = hasValue(primaryCategoryName)
    ? primaryCategoryName
    : "business";
  const categoryName = rawCategoryName
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const categoryAnswer = `We are a ${categoryName}.`;

  // Basic Info - Always included
  if (hasValue(hoursAnswer)) {
    entries.push({
      question: "What are your opening hours?",
      answer: hoursAnswer,
      category: "hours",
    });

    // Smart alternative: Weekend/holiday hours
    entries.push({
      question: "Are you open on weekends?",
      answer:
        hoursAnswer.includes("Saturday") || hoursAnswer.includes("Sunday")
          ? `Yes! Here are our hours:\n${hoursAnswer}`
          : "Please check our opening hours or contact us for weekend availability.",
      category: "hours",
    });
  }

  if (hasValue(addressAnswer)) {
    entries.push({
      question: "Where are you located?",
      answer: addressAnswer,
      category: "location",
    });

    // Smart alternative: Directions/landmarks
    entries.push({
      question: "How do I get to your location?",
      answer: `We are located at: ${addressAnswer}. You can use Google Maps for directions.`,
      category: "location",
    });
  }

  if (hasValue(googleData.phoneNumbers?.primaryPhone)) {
    entries.push({
      question: "What is your phone number?",
      answer: phoneAnswer,
      category: "contact",
    });

    // Smart alternative: WhatsApp (common in UAE/Middle East)
    entries.push({
      question: "Do you have WhatsApp?",
      answer: `You can reach us at ${phoneAnswer}. Please contact us to confirm WhatsApp availability.`,
      category: "contact",
    });
  }

  // Website
  entries.push({
    question: "Do you have a website?",
    answer: websiteAnswer,
    category: "contact",
  });

  // Smart addition: Social media
  entries.push({
    question: "Do you have social media?",
    answer:
      "Yes! Follow us on Instagram and Facebook for updates, offers, and behind-the-scenes content.",
    category: "contact",
  });

  entries.push({
    question: "What type of business are you?",
    answer: categoryAnswer,
    category: "services",
  });

  // Determine business type and add category-specific FAQs
  const businessType = extractBusinessType(categoryName);

  // Find matching template using the mapping
  // First check direct mapping, then fallback to partial matching, then default
  let templateKey = BUSINESS_TYPE_TO_TEMPLATE[businessType];

  if (!hasValue(templateKey)) {
    // Fallback: try partial matching
    for (const key of Object.keys(FAQ_TEMPLATES)) {
      if (businessType.includes(key) || key.includes(businessType)) {
        templateKey = key;
        break;
      }
    }
  }

  // Final fallback to default
  if (!hasValue(templateKey) || !isDefined(FAQ_TEMPLATES[templateKey])) {
    templateKey = "default";
  }

  // Add business-specific FAQ entries
  const templates = isDefined(FAQ_TEMPLATES[templateKey])
    ? FAQ_TEMPLATES[templateKey]
    : FAQ_TEMPLATES.default;
  const existingQuestions = new Set(
    entries.map((e) => e.question.toLowerCase()),
  );

  for (const template of templates) {
    // Skip if already exists
    if (existingQuestions.has(template.question.toLowerCase())) {
      continue;
    }

    entries.push({
      question: template.question,
      answer: template.answer,
      category: template.category,
    });
  }

  return entries;
}

/**
 * Format business hours for display
 */
function formatBusinessHours(periods: TimePeriod[]): string | null {
  if (periods.length === 0) return null;

  try {
    // Check if 24/7
    const is247 = periods.every(
      (p: TimePeriod) => !p.openTime && p.closeTime?.hours === 24,
    );

    if (is247) {
      return "We are open 24/7, every day of the week!";
    }

    // Format individual days
    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const schedule = periods.map((period) => {
      const day = hasValue(period.openDay)
        ? dayNames[getDayIndex(period.openDay)]
        : "Unknown";
      const open = formatTime(period.openTime);
      const close = formatTime(period.closeTime);
      return `${day}: ${open} - ${close}`;
    });

    return schedule.join("\n");
  } catch {
    return null;
  }
}

function getDayIndex(day: string): number {
  const days: Record<string, number> = {
    SUNDAY: 0,
    MONDAY: 1,
    TUESDAY: 2,
    WEDNESDAY: 3,
    THURSDAY: 4,
    FRIDAY: 5,
    SATURDAY: 6,
  };
  return days[day] ?? 0;
}

function formatTime(
  time: mybusinessbusinessinformation_v1.Schema$TimeOfDay | null | undefined,
): string {
  if (!time) return "Closed";
  const hours = time.hours ?? 0;
  const minutes = time.minutes ?? 0;
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${displayHours}:${minutes.toString().padStart(2, "0")} ${period}`;
}

/**
 * Format address for display
 */
function formatAddress(
  address: PostalAddress | null | undefined,
): string | null {
  if (!address) return null;

  const parts: string[] = [];

  const addressLines = address.addressLines ?? [];
  if (addressLines.length > 0) {
    parts.push(...addressLines);
  }

  const locality = address.locality;
  if (hasValue(locality)) {
    parts.push(locality);
  }

  const administrativeArea = address.administrativeArea;
  if (hasValue(administrativeArea)) {
    parts.push(administrativeArea);
  }

  const postalCode = address.postalCode;
  if (hasValue(postalCode)) {
    parts.push(postalCode);
  }

  return parts.join(", ") || null;
}

// ============================================================================
// RECOMMENDED SETTINGS BY BUSINESS TYPE
// ============================================================================
interface RecommendedSettings {
  voiceTone: "formal" | "casual" | "friendly" | "witty" | "empathetic";
  languageStyle: "modern" | "traditional" | "direct";
  useEmojis: boolean;
  neverMention: string[];
  allowDiscountOffers: boolean;
  refundPolicy: string;
  bookingPolicy: string;
}

interface SmartDefaultDNA extends RecommendedSettings {
  signature: string;
  businessType: string;
  keyServices: string[];
  keywords: string[];
  contactPhone: string | null;
  knowledgeBase: string | null;
}

const RECOMMENDED_SETTINGS: Record<string, RecommendedSettings> = {
  nightclub: {
    voiceTone: "witty",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "alcohol prices", "negative incidents"],
    allowDiscountOffers: false,
    refundPolicy:
      "Table reservations require 24-hour cancellation notice for refund.",
    bookingPolicy:
      "VIP reservations recommended. Walk-ins welcome based on capacity.",
  },
  bar: {
    voiceTone: "witty",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "alcohol prices"],
    allowDiscountOffers: false,
    refundPolicy: "Please contact us regarding reservation cancellations.",
    bookingPolicy: "Reservations recommended for large groups.",
  },
  lounge: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "pricing details"],
    allowDiscountOffers: false,
    refundPolicy: "Please contact us regarding reservation cancellations.",
    bookingPolicy: "Reservations recommended for VIP seating.",
  },
  restaurant: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "food poisoning", "negative reviews"],
    allowDiscountOffers: true,
    refundPolicy:
      "We strive for your satisfaction. Please contact us with any concerns.",
    bookingPolicy: "Reservations recommended for weekends. Walk-ins welcome.",
  },
  cafe: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors"],
    allowDiscountOffers: true,
    refundPolicy: "Please contact us with any concerns.",
    bookingPolicy: "No reservations needed. Walk-ins welcome!",
  },
  hotel: {
    voiceTone: "formal",
    languageStyle: "traditional",
    useEmojis: false,
    neverMention: ["competitors", "room issues", "overbooking"],
    allowDiscountOffers: true,
    refundPolicy:
      "Cancellation policy varies by booking type. See confirmation for details.",
    bookingPolicy:
      "Check-in: 3:00 PM | Check-out: 12:00 PM. Early/late requests subject to availability.",
  },
  spa: {
    voiceTone: "empathetic",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "hygiene issues", "staff problems"],
    allowDiscountOffers: true,
    refundPolicy: "24-hour cancellation notice required for full refund.",
    bookingPolicy:
      "Advance booking recommended. Arrive 15 minutes early for your appointment.",
  },
  beauty_salon: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "bad results", "hygiene issues"],
    allowDiscountOffers: true,
    refundPolicy:
      "Your satisfaction is our priority. Contact us within 48 hours with concerns.",
    bookingPolicy: "Appointments recommended. Walk-ins based on availability.",
  },
  fitness: {
    voiceTone: "friendly",
    languageStyle: "direct",
    useEmojis: true,
    neverMention: ["competitors", "injuries", "membership issues"],
    allowDiscountOffers: true,
    refundPolicy:
      "Membership fees are non-refundable. Freeze options available.",
    bookingPolicy:
      "Class bookings recommended via app. Gym access 24/7 for members.",
  },
  // Healthcare & Aesthetics (Specialized)
  dental_clinic: {
    voiceTone: "friendly", // أطباء الأسنان يحتاجون لكسر حاجز الخوف
    languageStyle: "modern",
    useEmojis: true, // مسموح بشكل خفيف (مثل 🦷 ✨)
    neverMention: ["competitors", "pain", "cheap prices", "guarantees"],
    allowDiscountOffers: true, // للعروض التجميلية فقط
    refundPolicy: "Please contact clinic management regarding treatment plans.",
    bookingPolicy: "Appointment required. 24h cancellation notice required.",
  },
  aesthetic_clinic: {
    voiceTone: "empathetic", // التركيز على الجمال والثقة
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["botched", "pain", "side effects", "competitors"],
    allowDiscountOffers: true,
    refundPolicy: "Packages are non-refundable once started.",
    bookingPolicy: "Consultation required before treatment.",
  },
  plastic_surgery: {
    voiceTone: "formal", // جراح تجميل يجب أن يكون وقوراً
    languageStyle: "traditional",
    useEmojis: false,
    neverMention: ["cheap", "discount", "guarantee", "pain"],
    allowDiscountOffers: false, // ممنوع العروض الرخيصة في الجراحة
    refundPolicy:
      "Surgical fees generally non-refundable. Discuss with coordinator.",
    bookingPolicy: "Consultation fee applies. Pre-screening required.",
  },
  medical_general: {
    voiceTone: "empathetic",
    languageStyle: "traditional",
    useEmojis: false,
    neverMention: ["competitors", "medical errors", "malpractice"],
    allowDiscountOffers: false,
    refundPolicy: "Please contact our billing department for any concerns.",
    bookingPolicy: "Appointments required. Emergency cases seen immediately.",
  },
  retail: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors", "pricing complaints"],
    allowDiscountOffers: true,
    refundPolicy: "Returns accepted within 14 days with receipt.",
    bookingPolicy: "No appointment needed. Walk-ins welcome!",
  },
  professional_services: {
    voiceTone: "formal",
    languageStyle: "traditional",
    useEmojis: false,
    neverMention: ["competitors", "case details", "client information"],
    allowDiscountOffers: false,
    refundPolicy: "Please contact us regarding billing concerns.",
    bookingPolicy: "Consultations by appointment only.",
  },
  entertainment: {
    voiceTone: "witty",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors"],
    allowDiscountOffers: true,
    refundPolicy: "Refunds available up to 24 hours before event.",
    bookingPolicy: "Advance booking recommended for popular events.",
  },
  default: {
    voiceTone: "friendly",
    languageStyle: "modern",
    useEmojis: true,
    neverMention: ["competitors"],
    allowDiscountOffers: false,
    refundPolicy: "Please contact us with any concerns.",
    bookingPolicy: "Contact us to schedule.",
  },
};

/**
 * Get recommended settings for a business type
 */
export function getRecommendedSettings(
  businessType: string,
): RecommendedSettings {
  return RECOMMENDED_SETTINGS[businessType] ?? RECOMMENDED_SETTINGS.default;
}

/**
 * Generate a default signature based on business name and type
 */
export function generateDefaultSignature(
  businessName: string,
  businessType?: string,
): string {
  // Clean up business name (remove common suffixes)
  const cleanName =
    businessName
      .replace(
        /\s*(LLC|Inc|Ltd|Corp|Co\.?|Restaurant|Hotel|Spa|Salon|Gym|Clinic)\.?\s*$/i,
        "",
      )
      .trim() || businessName;

  // Different signature styles based on business type
  const signatureTemplates: Record<string, string[]> = {
    nightclub: [`See you soon!\n${cleanName} Team`, `Party on!\n${cleanName}`],
    restaurant: [
      `Bon Appetit!\n${cleanName} Team`,
      `We look forward to serving you!\n${cleanName}`,
    ],
    hotel: [
      `We look forward to hosting you!\n${cleanName} Team`,
      `Warm regards,\n${cleanName} Concierge`,
    ],
    spa: [`Relax & Rejuvenate,\n${cleanName} Team`, `Warmly,\n${cleanName}`],
    salon: [
      `Looking forward to seeing you!\n${cleanName} Team`,
      `Best,\n${cleanName}`,
    ],
    gym: [
      `Stay Strong!\n${cleanName} Team`,
      `Let's achieve your goals together!\n${cleanName}`,
    ],
    clinic: [
      `Wishing you good health,\n${cleanName} Team`,
      `Best regards,\n${cleanName}`,
    ],
    default: [
      `Best regards,\n${cleanName} Team`,
      `Thank you for reaching out!\n${cleanName}`,
    ],
  };

  const signatureKey = hasValue(businessType) ? businessType : "default";
  const templates = signatureTemplates[signatureKey] ?? signatureTemplates.default;
  return templates[0]; // Use first template as default
}

/**
 * Map user-selected business type (from onboarding) to internal business type
 * This ensures the user's choice maps to the correct AI settings
 */
function mapUserBusinessType(userType: string): string {
  const mapping: Record<string, string> = {
    // Medical types - user selects "medical", we use specific clinic types
    medical: "dental_clinic", // Default to dental, will be refined by Google category
    restaurant: "restaurant",
    retail: "retail",
    services: "professional_services",
    other: "general",
  };
  return mapping[userType] || userType;
}

/**
 * Refine business type based on both user preference and Google category
 * This allows combining user intent with Google's more specific categorization
 */
function refineBusinessType(userType: string, googleCategory: string): string {
  const categoryLower = googleCategory.toLowerCase();

  // If user selected "medical", refine based on Google category
  if (userType === "medical") {
    if (categoryLower.includes("dent") || categoryLower.includes("orthodon")) {
      return "dental_clinic";
    }
    if (
      categoryLower.includes("dermat") ||
      categoryLower.includes("skin") ||
      categoryLower.includes("laser") ||
      categoryLower.includes("aesthetic")
    ) {
      return "aesthetic_clinic";
    }
    if (
      categoryLower.includes("plastic") ||
      categoryLower.includes("cosmetic surgery")
    ) {
      return "plastic_surgery";
    }
    return "medical_general";
  }

  // For other types, use the mapping
  return mapUserBusinessType(userType);
}

/**
 * Create smart default DNA configuration from Google location data
 * Now includes all recommended settings auto-filled based on business type
 *
 * @param googleData - Google Business Profile data
 * @param preferredBusinessType - Optional user-selected type from onboarding (medical, restaurant, etc.)
 */
export function createSmartDefaultDNA(
  googleData: GoogleLocation,
  preferredBusinessType?: string | null,
): SmartDefaultDNA {
  const primaryCategoryName = googleData.categories?.primaryCategory?.displayName;
  const businessTitle = hasValue(googleData.title) ? googleData.title : "Business";
  const titleForExtraction = hasValue(googleData.title) ? googleData.title : null;
  const primaryCategory = hasValue(primaryCategoryName)
    ? primaryCategoryName
    : businessTitle;

  // Determine business type:
  // 1. If user selected a type in onboarding, use that (refined by Google category for medical)
  // 2. Otherwise, extract from Google category
  let businessType: string;

  if (hasValue(preferredBusinessType)) {
    // User selected a type - refine it with Google's category for better accuracy
    businessType = refineBusinessType(preferredBusinessType, primaryCategory);
  } else {
    // No user preference - extract from Google data
    businessType = extractBusinessType(primaryCategory);
  }

  // Get recommended settings for this business type
  const recommended = getRecommendedSettings(businessType);

  const keyServices = extractKeyServices(titleForExtraction, primaryCategory);

  const keywords = extractKeywords(
    businessTitle,
    titleForExtraction,
    primaryCategory,
    googleData.storefrontAddress,
  );

  // Generate default signature
  const signature = generateDefaultSignature(businessTitle, businessType);

  // Return ALL settings auto-filled from recommended presets
  return {
    // Voice settings from recommended
    voiceTone: recommended.voiceTone,
    languageStyle: recommended.languageStyle,
    useEmojis: recommended.useEmojis,
    signature,

    // Business info
    businessType,
    keyServices,
    keywords,
    contactPhone: hasValue(googleData.phoneNumbers?.primaryPhone)
      ? googleData.phoneNumbers?.primaryPhone
      : null,
    knowledgeBase: hasValue(googleData.title) ? googleData.title : null,

    // Policies from recommended
    refundPolicy: recommended.refundPolicy,
    bookingPolicy: recommended.bookingPolicy,

    // Rules from recommended
    neverMention: recommended.neverMention,
    allowDiscountOffers: recommended.allowDiscountOffers,
  };
}
