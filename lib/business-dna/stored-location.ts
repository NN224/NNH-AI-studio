// lib/business-dna/stored-location.ts
// A `locations` row in the shape the DNA and knowledge-base builders read.
import type { GoogleLocation } from "@/lib/google/api-client";

interface StoredLocation {
  locationName: string | null;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: unknown;
  phone: string | null;
  websiteUrl: string | null;
  address: unknown;
  regularHours: unknown;
}

type Category = { name: string | null; displayName: string | null };

const text = (value: unknown): string | null =>
  typeof value === "string" && value !== "" ? value : null;

/** jsonb `[{ categoryId, displayName }]` written by the locations sync. */
function additionalCategories(raw: unknown): Category[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (c): c is Record<string, unknown> => typeof c === "object" && c !== null,
    )
    .map((c) => ({
      name: text(c.categoryId),
      displayName: text(c.displayName),
    }))
    .filter((c) => c.name !== null || c.displayName !== null);
}

export function storedLocationToGoogle(
  row: StoredLocation,
  googleLocationId: string,
): GoogleLocation {
  const primary: Category = {
    name: text(row.primaryCategoryId),
    displayName: text(row.primaryCategory),
  };
  const additional = additionalCategories(row.additionalCategories);
  const hasPrimary = primary.name !== null || primary.displayName !== null;
  const phone = text(row.phone);

  return {
    name: googleLocationId,
    title: row.locationName,
    storefrontAddress: row.address as GoogleLocation["storefrontAddress"],
    categories:
      hasPrimary || additional.length > 0
        ? {
            primaryCategory: hasPrimary ? primary : null,
            additionalCategories: additional,
          }
        : null,
    phoneNumbers: phone !== null ? { primaryPhone: phone } : null,
    websiteUri: row.websiteUrl,
    regularHours: row.regularHours as GoogleLocation["regularHours"],
  };
}
