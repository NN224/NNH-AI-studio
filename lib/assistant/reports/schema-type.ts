// lib/assistant/reports/schema-type.ts
// schema.org type(s) from Google categories: primary first, exact mappings only (owner decision
// 2026-12-12). Google takes several types as an @type array.
const EXACT_TYPES: Record<string, string> = {
  night_club: "NightClub",
  dance_club: "NightClub",
  disco_club: "NightClub",
  disco: "NightClub",
  bar: "BarOrPub",
  pub: "BarOrPub",
  cocktail_bar: "BarOrPub",
  lounge: "BarOrPub",
  wine_bar: "BarOrPub",
  sports_bar: "BarOrPub",
  restaurant: "Restaurant",
  cafe: "CafeOrCoffeeShop",
  coffee_shop: "CafeOrCoffeeShop",
  bakery: "Bakery",
  beauty_salon: "BeautySalon",
  hair_salon: "HairSalon",
  barber_shop: "HairSalon",
  nail_salon: "NailSalon",
  spa: "HealthAndBeautyBusiness",
  day_spa: "DaySpa",
  gym: "ExerciseGym",
  fitness_center: "ExerciseGym",
  hotel: "Hotel",
  dentist: "Dentist",
  dental_clinic: "Dentist",
};

const GENERIC = "LocalBusiness";

/** The most specific schema.org type for a Google category id; LocalBusiness otherwise. */
export function schemaTypeForCategory(categoryId: string | null): string {
  const id = (categoryId ?? "")
    .trim()
    .replace(/^categories\//, "")
    .replace(/^gcid:/, "");
  if (EXACT_TYPES[id] !== undefined) return EXACT_TYPES[id];
  return id.endsWith("_restaurant") ? "Restaurant" : GENERIC;
}

/** One type, or an array when additional categories map to other exact types. */
export function schemaTypes(
  primaryCategoryId: string | null,
  additionalCategoryIds: readonly string[],
): string | string[] {
  const types = [
    ...new Set(
      [primaryCategoryId, ...additionalCategoryIds]
        .map(schemaTypeForCategory)
        .filter((type) => type !== GENERIC),
    ),
  ];
  if (types.length === 0) return GENERIC;
  return types.length === 1 ? types[0] : types;
}
