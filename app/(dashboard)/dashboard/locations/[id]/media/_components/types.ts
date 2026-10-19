export interface MediaRow {
  id: string;
  googleMediaId: string;
  googleUrl: string;
  category: string | null;
  mediaFormat: string | null;
  description: string | null;
  createdAt: string;
}

export type MediaCategoryKey =
  | "ALL"
  | "EXTERIOR"
  | "INTERIOR"
  | "FOOD_AND_DRINK"
  | "MENU"
  | "AT_WORK"
  | "TEAMS"
  | "ADDITIONAL";

export const CATEGORIES: Array<{ key: MediaCategoryKey; labelKey: string }> = [
  { key: "ALL", labelKey: "category_all" },
  { key: "EXTERIOR", labelKey: "category_exterior" },
  { key: "INTERIOR", labelKey: "category_interior" },
  { key: "FOOD_AND_DRINK", labelKey: "category_food_and_drink" },
  { key: "MENU", labelKey: "category_menu" },
  { key: "AT_WORK", labelKey: "category_at_work" },
  { key: "TEAMS", labelKey: "category_teams" },
  { key: "ADDITIONAL", labelKey: "category_additional" },
];

/** Translation key for a stored Google category, or null when unknown. */
export function categoryLabelKey(category: string | null): string | null {
  const key = category?.toUpperCase();
  return (
    CATEGORIES.find((c) => c.key !== "ALL" && c.key === key)?.labelKey ?? null
  );
}
