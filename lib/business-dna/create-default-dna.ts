// lib/business-dna/create-default-dna.ts
// A location's first Business DNA when an owner action needs one before the
// DNA sync made it: the same defaults the sync would write.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessDna,
  googleAccounts,
  locations,
  profiles,
} from "@/lib/db/schema";
import { createSmartDefaultDNA } from "./extractors";
import { storedLocationToGoogle } from "./stored-location";

/** The caller must have checked that the location is the user's. */
export async function insertDefaultDna(locationId: string): Promise<{
  id: string;
  businessType: string;
  keyServices: string[];
}> {
  const [row] = await db
    .select({
      googleLocationId: locations.googleLocationId,
      locationName: locations.locationName,
      primaryCategory: locations.primaryCategory,
      primaryCategoryId: locations.primaryCategoryId,
      additionalCategories: locations.additionalCategories,
      phone: locations.phone,
      websiteUrl: locations.websiteUrl,
      address: locations.address,
      regularHours: locations.regularHours,
      preferredBusinessType: profiles.preferredBusinessType,
    })
    .from(locations)
    .leftJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .leftJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  if (row === undefined) throw new Error("Location not found");

  const defaults = createSmartDefaultDNA(
    storedLocationToGoogle(row, row.googleLocationId),
    row.preferredBusinessType,
  );
  const [dna] = await db
    .insert(businessDna)
    .values({ locationId, ...defaults, isActive: true, version: 1 })
    .returning({
      id: businessDna.id,
      businessType: businessDna.businessType,
      keyServices: businessDna.keyServices,
    });
  return dna;
}
