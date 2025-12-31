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

/**
 * Extract business type from Google primary category
 */
export function extractBusinessType(primaryCategory?: string | null): string {
  if (!primaryCategory) return "business";

  const categoryLower = primaryCategory.toLowerCase();

  // Mapping of Google categories to business types
  const categoryMapping: Record<string, string> = {
    // Hospitality & Food
    "restaurant": "restaurant",
    "cafe": "cafe",
    "bar": "bar",
    "night_club": "nightclub",
    "nightclub": "nightclub",
    "lounge": "lounge",
    "hotel": "hotel",

    // Healthcare
    "clinic": "healthcare",
    "hospital": "healthcare",
    "doctor": "healthcare",
    "dentist": "healthcare",
    "pharmacy": "healthcare",

    // Beauty & Wellness
    "spa": "spa",
    "beauty_salon": "beauty_salon",
    "salon": "beauty_salon",
    "gym": "fitness",
    "fitness": "fitness",

    // Retail
    "store": "retail",
    "shop": "retail",
    "boutique": "retail",
    "clothing": "retail",

    // Services
    "lawyer": "professional_services",
    "attorney": "professional_services",
    "accountant": "professional_services",
    "consultant": "professional_services",

    // Entertainment
    "cinema": "entertainment",
    "theater": "entertainment",
    "museum": "entertainment",
    "live_music": "entertainment",
  };

  // Check for exact matches or partial matches
  for (const [key, value] of Object.entries(categoryMapping)) {
    if (categoryLower.includes(key)) {
      return value;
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
  category?: string | null
): string[] {
  const services: string[] = [];

  if (!description && !category) return [];

  const text = `${description || ""} ${category || ""}`.toLowerCase();

  // Default services based on business category
  const categoryDefaults: Record<string, string[]> = {
    // Nightlife
    "night_club": ["VIP Tables & Bottle Service", "Live DJ & Music", "Dance Floor", "Private Events"],
    "nightclub": ["VIP Tables & Bottle Service", "Live DJ & Music", "Dance Floor", "Private Events"],
    "night club": ["VIP Tables & Bottle Service", "Live DJ & Music", "Dance Floor", "Private Events"],
    "bar": ["Drinks & Cocktails", "Live Music", "Private Events"],
    "lounge": ["VIP Seating", "Drinks & Cocktails", "Live Entertainment"],

    // Restaurant/Food
    "restaurant": ["Dine-in", "Reservations", "Takeout"],
    "cafe": ["Coffee & Beverages", "Pastries", "Free WiFi"],
    "bakery": ["Fresh Baked Goods", "Custom Orders", "Catering"],

    // Healthcare
    "clinic": ["Appointments", "Consultations", "Emergency Services"],
    "hospital": ["Emergency Services", "Inpatient Care", "Outpatient Services"],
    "dentist": ["Dental Checkups", "Teeth Cleaning", "Cosmetic Dentistry"],
    "pharmacy": ["Prescriptions", "Health Consultations", "Home Delivery"],

    // Beauty/Wellness
    "spa": ["Massage", "Facials", "Body Treatments", "Relaxation"],
    "beauty_salon": ["Hair Services", "Nail Services", "Makeup", "Waxing"],
    "salon": ["Hair Services", "Nail Services", "Makeup"],
    "gym": ["Gym Equipment", "Personal Training", "Group Classes"],
    "fitness": ["Workouts", "Personal Training", "Group Classes"],

    // Retail
    "store": ["Shopping", "Product Catalog", "Customer Service"],
    "shop": ["Shopping", "Product Catalog", "Customer Service"],
    "boutique": ["Fashion", "Accessories", "Personal Styling"],

    // Hotel
    "hotel": ["Accommodation", "Room Service", "Concierge", "Amenities"],
  };

  // First, check for category-based defaults
  for (const [catKey, defaultServices] of Object.entries(categoryDefaults)) {
    if (text.includes(catKey)) {
      services.push(...defaultServices);
      break; // Use first match
    }
  }

  // Then, look for additional keywords in description
  const servicePatterns = [
    // Additional services from description
    { keywords: ["vip", "bottle service"], service: "VIP Tables & Bottle Service" },
    { keywords: ["dj", "live music"], service: "Live DJ & Music" },
    { keywords: ["delivery", "takeout", "take-out"], service: "Delivery & Takeout" },
    { keywords: ["reservation", "booking"], service: "Reservations" },
    { keywords: ["catering"], service: "Catering" },
    { keywords: ["outdoor", "terrace", "patio"], service: "Outdoor Seating" },
    { keywords: ["parking"], service: "Parking Available" },
    { keywords: ["wifi", "wi-fi"], service: "Free WiFi" },
    { keywords: ["24 hour", "24/7"], service: "Open 24/7" },
  ];

  for (const pattern of servicePatterns) {
    if (pattern.keywords.some(keyword => text.includes(keyword))) {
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
  address?: { locality?: string | null; administrativeArea?: string | null } | null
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

  // Add category
  if (category) {
    keywords.push(category.toLowerCase());

    // Add variations
    const categoryWords = category.toLowerCase().split(/[\s_]/);
    keywords.push(...categoryWords.filter(w => w.length > 3));
  }

  // Add location
  if (address?.locality) {
    keywords.push(address.locality.toLowerCase());
    keywords.push(`${category || "business"} ${address.locality}`.toLowerCase());
  }

  if (address?.administrativeArea) {
    keywords.push(address.administrativeArea.toLowerCase());
  }

  // Extract important words from description
  if (description) {
    const importantWords = description
      .toLowerCase()
      .split(/\s+/)
      .filter(word =>
        word.length > 5 &&
        !["the", "and", "for", "with", "from", "that", "this", "your", "our"].includes(word)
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
  description?: string | null
): "formal" | "casual" | "friendly" | "witty" | "empathetic" {
  const descLower = (description || "").toLowerCase();

  // Professional/Formal businesses
  if (["healthcare", "professional_services", "lawyer", "accountant"].includes(businessType)) {
    return "empathetic";
  }

  // Casual/Fun businesses
  if (["nightclub", "bar", "lounge", "entertainment"].includes(businessType)) {
    // Check for luxury indicators
    if (descLower.includes("luxury") || descLower.includes("exclusive") || descLower.includes("vip")) {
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
  const noEmojiTypes = ["healthcare", "professional_services", "lawyer", "accountant"];
  return !noEmojiTypes.includes(businessType);
}

/**
 * Create initial knowledge base entries from Google location data
 */
export function createInitialKnowledgeBase(
  googleData: GoogleLocation
): Array<{ question: string; answer: string; category: string }> {
  const entries: Array<{ question: string; answer: string; category: string }> = [];

  // Hours
  if (googleData.regularHours?.periods) {
    const hours = formatBusinessHours(googleData.regularHours.periods);
    if (hours) {
      entries.push({
        question: "What are your opening hours?",
        answer: hours,
        category: "hours",
      });
    }
  }

  // Location/Address
  if (googleData.storefrontAddress) {
    const address = formatAddress(googleData.storefrontAddress);
    if (address) {
      entries.push({
        question: "Where are you located?",
        answer: address,
        category: "location",
      });

      entries.push({
        question: "What is your address?",
        answer: address,
        category: "location",
      });
    }
  }

  // Contact - Phone
  if (googleData.phoneNumbers?.primaryPhone) {
    entries.push({
      question: "What is your phone number?",
      answer: googleData.phoneNumbers.primaryPhone,
      category: "contact",
    });

    entries.push({
      question: "How can I contact you?",
      answer: `You can call us at ${googleData.phoneNumbers.primaryPhone}`,
      category: "contact",
    });
  }

  // Website
  if (googleData.websiteUri) {
    entries.push({
      question: "Do you have a website?",
      answer: `Yes, visit us at ${googleData.websiteUri}`,
      category: "contact",
    });
  }

  // Category/Services
  if (googleData.categories?.primaryCategory?.displayName) {
    entries.push({
      question: "What type of business are you?",
      answer: `We are a ${googleData.categories.primaryCategory.displayName}`,
      category: "services",
    });
  }

  return entries;
}

/**
 * Format business hours for display
 */
function formatBusinessHours(periods: TimePeriod[]): string | null {
  if (!periods || periods.length === 0) return null;

  try {
    // Check if 24/7
    const is247 = periods.every((p: TimePeriod) =>
      !p.openTime && p.closeTime?.hours === 24
    );

    if (is247) {
      return "We are open 24/7, every day of the week!";
    }

    // Format individual days
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const schedule = periods.map((period) => {
      const day = period.openDay ? dayNames[getDayIndex(period.openDay)] : "Unknown";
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
    "SUNDAY": 0,
    "MONDAY": 1,
    "TUESDAY": 2,
    "WEDNESDAY": 3,
    "THURSDAY": 4,
    "FRIDAY": 5,
    "SATURDAY": 6,
  };
  return days[day] ?? 0;
}

function formatTime(time: mybusinessbusinessinformation_v1.Schema$TimeOfDay | null | undefined): string {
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
function formatAddress(address: PostalAddress | null | undefined): string | null {
  if (!address) return null;

  const parts: string[] = [];

  if (address.addressLines?.length) {
    parts.push(...address.addressLines);
  }

  if (address.locality) {
    parts.push(address.locality);
  }

  if (address.administrativeArea) {
    parts.push(address.administrativeArea);
  }

  if (address.postalCode) {
    parts.push(address.postalCode);
  }

  return parts.join(", ") || null;
}

/**
 * Create smart default DNA configuration from Google location data
 */
export function createSmartDefaultDNA(googleData: GoogleLocation) {
  const primaryCategory = googleData.categories?.primaryCategory?.displayName ||
                         googleData.title ||
                         "business";

  const businessType = extractBusinessType(primaryCategory);
  const voiceTone = inferVoiceTone(businessType, googleData.title);
  const useEmojis = shouldUseEmojis(businessType);

  const keyServices = extractKeyServices(
    googleData.title,
    primaryCategory
  );

  const keywords = extractKeywords(
    googleData.title || "Business",
    googleData.title,
    primaryCategory,
    googleData.storefrontAddress
  );

  return {
    voiceTone,
    languageStyle: "modern" as const,
    useEmojis,
    businessType,
    keyServices,
    keywords,
    contactPhone: googleData.phoneNumbers?.primaryPhone || null,
    knowledgeBase: googleData.title || null,
  };
}
