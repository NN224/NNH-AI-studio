// app/data/category-check-source.ts
// Data Access Layer for the "Category check" report: the venue's current categories and the
// Profile tab's own suggestions (getCategorySuggestions). Ownership is checked by getLocation.
import { logger } from "@/lib/logger";
import { getLocation } from "@/app/data/locations";
import { getCategorySuggestions } from "@/app/data/category-suggestions";
import { buildCategoryCheck } from "@/lib/assistant/reports/categories";
import type { CategoryCheckContent } from "@/lib/assistant/reports/types";

/** Null only when the location is not the signed-in user's. */
export async function getCategoryCheckContent(
  locationId: string,
): Promise<CategoryCheckContent | null> {
  const location = await getLocation(locationId);
  if (location === null) return null;
  // A failed suggestion source leaves the report with the current categories and a note.
  const suggestions = await getCategorySuggestions(locationId).catch(
    (error: unknown) => {
      logger.warn({
        action: "categoryCheckReport",
        locationId,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    },
  );
  return buildCategoryCheck({
    primary: location.primaryCategory,
    // Older rows may hold plain names (categoryTexts in audit-report-facts reads both shapes).
    additional: ((location.additionalCategories ?? []) as unknown[]).map((c) =>
      typeof c === "string"
        ? c
        : ((c as { displayName?: string } | null)?.displayName ?? ""),
    ),
    suggestions,
  });
}
