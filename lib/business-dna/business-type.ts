// lib/business-dna/business-type.ts
// The one place that decides a location's business type (owner decision 2026-11-13):
// primary category, then each additional category, then the onboarding choice.
import type { GoogleLocation } from "@/lib/google/api-client";

type Categories = NonNullable<GoogleLocation["categories"]>;
type Category = NonNullable<Categories["primaryCategory"]>;

interface BusinessTypeInput {
  categories?: GoogleLocation["categories"];
  title?: string | null;
  /** The profile-wide choice from onboarding (medical, restaurant, ...). */
  preferredType?: string | null;
}

const GENERIC_TYPE = "business";

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

// Order matters: more specific first. A keyword wrapped in spaces must be a
// whole word (" bar " is not "barbecue", " disco " is not "discount").
const TYPE_KEYWORDS: ReadonlyArray<{ keywords: string[]; type: string }> = [
  {
    keywords: ["night club", "nightclub", "dance club", " disco "],
    type: "nightclub",
  },
  {
    keywords: [" bar ", " pub ", "gastropub", "brewpub", "tavern"],
    type: "bar",
  },
  { keywords: ["lounge", "cocktail bar"], type: "lounge" },
  { keywords: ["restaurant", "eatery", "dining"], type: "restaurant" },
  { keywords: ["cafe", "coffee", "coffeehouse"], type: "cafe" },
  { keywords: ["hotel", "resort", " inn "], type: "hotel" },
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
  { keywords: [" spa ", "wellness"], type: "spa" },
  { keywords: ["beauty salon", "hair salon", "salon"], type: "beauty_salon" },
  { keywords: ["gym", "fitness", "health club"], type: "fitness" },
  {
    keywords: ["store", "shop", "boutique", "retail", "clothing"],
    type: "retail",
  },
  {
    keywords: ["lawyer", "attorney", "accountant", "consultant", "law firm"],
    type: "professional_services",
  },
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

const ONBOARDING_TYPES: Record<string, string> = {
  restaurant: "restaurant",
  retail: "retail",
  services: "professional_services",
  other: "general",
};

/** "categories/gcid:night_club" or "gcid:night_club" -> "night club". */
function idWords(name: string | null | undefined): string | null {
  if (!hasValue(name)) return null;
  return name
    .replace(/^categories\//, "")
    .replace(/^gcid:/, "")
    .replace(/_/g, " ");
}

function typeFromText(text: string | null | undefined): string | null {
  if (!hasValue(text)) return null;
  const words = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const match = TYPE_KEYWORDS.find((pattern) =>
    pattern.keywords.some((keyword) => words.includes(keyword)),
  );
  return match?.type ?? null;
}

/** Google's id first: display names are localised, ids are not. */
function typeFromCategory(category: Category): string | null {
  return (
    typeFromText(idWords(category.name)) ?? typeFromText(category.displayName)
  );
}

/** English words for a category: its id when known, else its display name. */
export function categoryLabel(
  category: Category | null | undefined,
): string | null {
  const fromId = idWords(category?.name);
  if (fromId !== null) return fromId;
  return hasValue(category?.displayName) ? category.displayName : null;
}

function refineOnboardingType(userType: string, hint: string): string {
  if (userType !== "medical") return ONBOARDING_TYPES[userType] ?? userType;
  const text = hint.toLowerCase();
  if (text.includes("dent") || text.includes("orthodon")) {
    return "dental_clinic";
  }
  if (["dermat", "skin", "laser", "aesthetic"].some((k) => text.includes(k))) {
    return "aesthetic_clinic";
  }
  if (text.includes("plastic") || text.includes("cosmetic surgery")) {
    return "plastic_surgery";
  }
  return "medical_general";
}

export function decideBusinessType(input: BusinessTypeInput): string {
  const { categories, title, preferredType } = input;
  const all = [
    categories?.primaryCategory,
    ...(categories?.additionalCategories ?? []),
  ].filter((c): c is Category => c !== null && c !== undefined);

  for (const category of all) {
    const type = typeFromCategory(category);
    if (type !== null) return type;
  }

  // Nothing specific from Google: the title stands in only when there is no primary category.
  const hint = categoryLabel(categories?.primaryCategory) ?? title ?? "";
  if (hasValue(preferredType)) return refineOnboardingType(preferredType, hint);
  return typeFromText(hint) ?? GENERIC_TYPE;
}
