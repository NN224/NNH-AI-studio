import {
  Flame,
  CalendarCheck,
  Utensils,
  CreditCard,
  Wifi,
  Car,
  Accessibility,
  Sparkles,
} from "lucide-react";
import type { AttributeGroup, GroupCategory } from "./types";

export const CATEGORY_ORDER: Record<GroupCategory, number> = {
  highlights: 1,
  planning: 2,
  dining: 3,
  payments: 4,
  amenities: 5,
  parking: 6,
  accessibility: 7,
  other: 8,
};

function classifyAttributeId(attrId: string): GroupCategory {
  const id = attrId.toLowerCase();

  // Accessibility (wheelchair, accessibility)
  if (
    id.includes("wheelchair") ||
    id.includes("accessible") ||
    id.includes("accessibility") ||
    id.includes("hearing_loop") ||
    id.includes("braille")
  ) {
    return "accessibility";
  }

  // Parking (parking, valet, garage)
  if (id.includes("parking") || id.includes("valet") || id.includes("garage")) {
    return "parking";
  }

  // Payments (pay_, credit_card, etc.)
  if (
    id.startsWith("pay_") ||
    id.includes("payment") ||
    id.includes("credit_card") ||
    id.includes("debit_card") ||
    id.includes("cash") ||
    id.includes("check_accepted") ||
    id.includes("nfc")
  ) {
    return "payments";
  }

  // Highlights & offerings (live music, cocktails, rooftop, bar, entertainment)
  if (
    id.includes("live_music") ||
    id.includes("cocktail") ||
    id.includes("rooftop") ||
    id.includes("bar") ||
    id.includes("beer") ||
    id.includes("wine") ||
    id.includes("liquor") ||
    id.includes("alcohol") ||
    id.includes("dancing") ||
    id.includes("dj") ||
    id.includes("karaoke") ||
    id.includes("happy_hour") ||
    id.includes("sports_broadcast") ||
    id.includes("highlight") ||
    id.includes("offering") ||
    id.includes("specialty")
  ) {
    return "highlights";
  }

  // Planning / reservations
  if (
    id.includes("reservation") ||
    id.includes("planning") ||
    id.includes("booking") ||
    id.includes("appointment") ||
    id.includes("membership_required")
  ) {
    return "planning";
  }

  // Dining options
  if (
    id.includes("dining") ||
    id.includes("breakfast") ||
    id.includes("brunch") ||
    id.includes("lunch") ||
    id.includes("dinner") ||
    id.includes("dessert") ||
    id.includes("catering") ||
    id.includes("takeout") ||
    id.includes("delivery") ||
    id.includes("dine_in") ||
    id.includes("outdoor_seating") ||
    id.includes("counter_service") ||
    id.includes("seating") ||
    id.includes("buffet") ||
    id.includes("food")
  ) {
    return "dining";
  }

  // Amenities
  if (
    id.includes("wifi") ||
    id.includes("restroom") ||
    id.includes("amenit") ||
    id.includes("dog") ||
    id.includes("pet") ||
    id.includes("kid") ||
    id.includes("children") ||
    id.includes("pool") ||
    id.includes("crowd") ||
    id.includes("atmosphere") ||
    id.includes("air_conditioning") ||
    id.includes("smoking")
  ) {
    return "amenities";
  }

  return "other";
}

export function classifyGroup(group: AttributeGroup): GroupCategory {
  const counts: Record<GroupCategory, number> = {
    highlights: 0,
    planning: 0,
    dining: 0,
    payments: 0,
    amenities: 0,
    parking: 0,
    accessibility: 0,
    other: 0,
  };

  for (const item of group.attributes) {
    const cat = classifyAttributeId(item.metadata.attributeId);
    counts[cat]++;
  }

  let bestCategory: GroupCategory = "other";
  let maxCount = 0;

  const categories: GroupCategory[] = [
    "highlights",
    "planning",
    "dining",
    "payments",
    "amenities",
    "parking",
    "accessibility",
  ];

  for (const cat of categories) {
    if (counts[cat] > maxCount) {
      maxCount = counts[cat];
      bestCategory = cat;
    }
  }

  return bestCategory;
}

/** The group's icon. Categories are not statuses, so the tile colour is one neutral at the caller. */
export function getGroupCategoryIcon(
  category: GroupCategory,
): React.ComponentType<{ className?: string }> {
  switch (category) {
    case "highlights":
      return Flame;
    case "planning":
      return CalendarCheck;
    case "dining":
      return Utensils;
    case "payments":
      return CreditCard;
    case "amenities":
      return Wifi;
    case "parking":
      return Car;
    case "accessibility":
      return Accessibility;
    case "other":
    default:
      return Sparkles;
  }
}
