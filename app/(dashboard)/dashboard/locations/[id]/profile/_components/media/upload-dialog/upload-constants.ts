import type { UploadCategory } from "./upload-types";

export const UPLOAD_CATEGORIES: Array<{
  value: UploadCategory;
  labelKey: string;
}> = [
  { value: "ADDITIONAL", labelKey: "category_additional" },
  { value: "EXTERIOR", labelKey: "category_exterior" },
  { value: "INTERIOR", labelKey: "category_interior" },
  { value: "FOOD_AND_DRINK", labelKey: "category_food_and_drink" },
  { value: "MENU", labelKey: "category_menu" },
  { value: "AT_WORK", labelKey: "category_at_work" },
  { value: "TEAMS", labelKey: "category_teams" },
];

export const DESCRIPTION_MAX = 300;
