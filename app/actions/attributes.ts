"use server";

import { revalidatePath, unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { buildAttributesPatch } from "@/lib/google/attributes-patch";
import { getAddressRegionCode } from "@/lib/google/location-patch";
import { createSafeAction } from "@/lib/safe-action";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/lib/db/schema";
import { logError, logWarn } from "@/lib/logger";
import { SOCIAL_ATTRIBUTE_IDS } from "@/lib/google/social-attributes";
import { diffAttributes, isGoogleSuggestion } from "@/lib/google/attribute-diff";

// ============================================
// TYPES
// ============================================

export interface AttributeMetadata {
  attributeId: string;
  displayName: string;
  groupDisplayName: string;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  valueMetadata?: Array<{
    value: string;
    displayName: string;
  }>;
  deprecated?: boolean;
}

export interface LocationAttribute {
  name: string; // e.g., "locations/123/attributes/has_wifi"
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  values?: Array<string | boolean>;
  repeatedEnumValue?: {
    setValues?: string[];
    unsetValues?: string[];
  };
  uriValues?: Array<{
    uri: string;
  }>;
}

export interface AttributeGroup {
  groupName: string;
  attributes: Array<{
    metadata: AttributeMetadata;
    value: LocationAttribute | null;
  }>;
}

export interface SuggestedAttribute {
  attributeId: string;
  displayName: string;
  groupDisplayName: string;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  valueMetadata?: Array<{
    value: string;
    displayName: string;
  }>;
  current: LocationAttribute | null;
  google: LocationAttribute | null;
}

type GoogleAccountAccessRecord = {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
};

// ============================================
// HELPER: Get Valid Access Token
// ============================================

async function getValidAccessToken(
  db: PostgresJsDatabase<typeof schema>,
  account: GoogleAccountAccessRecord,
): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000;

  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    try {
      const oauth2Client = getOAuth2Client();
      oauth2Client.setCredentials({ refresh_token: account.refreshToken });
      const { credentials } = await oauth2Client.refreshAccessToken();

      if ((credentials.access_token ?? "").trim() === "") return null;

      await db
        .update(googleAccounts)
        .set({
          accessToken: credentials.access_token as string,
          tokenExpiresAt:
            credentials.expiry_date !== undefined &&
            credentials.expiry_date !== null
              ? new Date(credentials.expiry_date)
              : null,
          updatedAt: new Date(),
        })
        .where(eq(googleAccounts.id, account.id));

      return credentials.access_token as string;
    } catch {
      return null;
    }
  }

  return account.accessToken;
}

async function getGoogleAccountForLocation(
  db: PostgresJsDatabase<typeof schema>,
  locationId: string,
): Promise<GoogleAccountAccessRecord> {
  const [locationRecord] = await db
    .select({
      accountId: locations.accountId,
    })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);

  if (
    locationRecord === undefined ||
    locationRecord.accountId === null ||
    locationRecord.accountId === undefined
  ) {
    throw new Error("Location not found");
  }

  const [account] = await db
    .select({
      id: googleAccounts.id,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
      tokenExpiresAt: googleAccounts.tokenExpiresAt,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.id, locationRecord.accountId))
    .limit(1);

  if (account === undefined) {
    throw new Error("Google account not found");
  }

  return account;
}

// ============================================
// GET AVAILABLE ATTRIBUTES FOR A CATEGORY
// ============================================

interface GoogleAttributeResponse {
  attributeMetadata?: Array<{
    parent?: string;
    attributeId?: string;
    displayName?: string;
    groupDisplayName?: string;
    valueType?: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
    valueMetadata?: Array<{
      value: string;
      displayName: string;
    }>;
    deprecated?: boolean;
  }>;
}

const getAvailableAttributesSchema = z.object({
  categoryId: z.string().min(1, "Category ID is required"),
  locationId: z.string().uuid("Invalid location ID").optional(),
  regionCode: z.string().optional(),
  languageCode: z.string().default("en"),
});

async function fetchCategoryAttributesFromGoogle(
  categoryId: string,
  regionCode: string,
  languageCode: string,
  accessToken: string,
): Promise<AttributeMetadata[]> {
  const categoryName = categoryId.startsWith("categories/")
    ? categoryId
    : `categories/${categoryId}`;

  const url = new URL(
    "https://mybusinessbusinessinformation.googleapis.com/v1/attributes",
  );
  url.searchParams.set("categoryName", categoryName);
  url.searchParams.set("regionCode", regionCode);
  url.searchParams.set("languageCode", languageCode);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }

  const data = (await response.json()) as GoogleAttributeResponse;

  return (data.attributeMetadata ?? []).map((attr) => {
    let attributeId = attr.parent ?? attr.attributeId ?? "";
    if (attributeId.startsWith("attributes/")) {
      attributeId = attributeId.replace("attributes/", "");
    }

    return {
      attributeId,
      displayName: attr.displayName ?? "",
      groupDisplayName: attr.groupDisplayName ?? "",
      valueType: attr.valueType ?? "BOOL",
      valueMetadata: attr.valueMetadata,
      deprecated: attr.deprecated,
    };
  });
}

const getCachedCategoryAttributes = (
  categoryId: string,
  regionCode: string,
  languageCode: string,
  accessToken: string,
): Promise<AttributeMetadata[]> =>
  unstable_cache(
    async () =>
      fetchCategoryAttributesFromGoogle(
        categoryId,
        regionCode,
        languageCode,
        accessToken,
      ),
    ["gbp-attribute-metadata", categoryId, regionCode, languageCode],
    {
      revalidate: 86400,
    },
  )();

const getAvailableAttributesAction = createSafeAction(
  getAvailableAttributesSchema,
  async (input, ctx) => {
    const startTime = Date.now();
    const { categoryId, locationId, languageCode } = input;
    let regionCode = input.regionCode;

    try {
      let account: GoogleAccountAccessRecord | null = null;

      if (locationId !== undefined) {
        if ((await ctx.helpers.verifyLocationOwnership(locationId)) !== true) {
          throw new Error(
            "Location not found or you don't have permission to access it.",
          );
        }

        const [locationRecord] = await ctx.db
          .select({
            accountId: locations.accountId,
            address: locations.address,
          })
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1);

        if (
          locationRecord === undefined ||
          locationRecord.accountId === null ||
          locationRecord.accountId === undefined
        ) {
          throw new Error("Location not found");
        }

        if (!regionCode || regionCode === "AE") {
          regionCode = getAddressRegionCode(locationRecord.address);
        }

        const [accountRecord] = await ctx.db
          .select({
            id: googleAccounts.id,
            accessToken: googleAccounts.accessToken,
            refreshToken: googleAccounts.refreshToken,
            tokenExpiresAt: googleAccounts.tokenExpiresAt,
          })
          .from(googleAccounts)
          .where(eq(googleAccounts.id, locationRecord.accountId))
          .limit(1);

        if (accountRecord === undefined) {
          throw new Error("Google account not found");
        }

        account = accountRecord;
      } else {
        const googleAccount = await ctx.db
          .select({
            id: googleAccounts.id,
            accessToken: googleAccounts.accessToken,
            refreshToken: googleAccounts.refreshToken,
            tokenExpiresAt: googleAccounts.tokenExpiresAt,
          })
          .from(googleAccounts)
          .where(eq(googleAccounts.profileId, ctx.user.id))
          .limit(1);

        if (googleAccount.length === 0) {
          throw new Error("No Google account connected");
        }

        account = googleAccount[0];
      }

      if (!regionCode) {
        regionCode = "AE";
      }

      const accessToken = await getValidAccessToken(ctx.db, account);

      if (accessToken === null || accessToken.trim() === "") {
        throw new Error("Failed to get access token");
      }

      const attributes = await getCachedCategoryAttributes(
        categoryId,
        regionCode,
        languageCode,
        accessToken,
      );

      const _duration = Date.now() - startTime;

      return { attributes };
    } catch (error) {
      const _duration = Date.now() - startTime;
      logError("❌ [Get Available Attributes] Failed", {
        userId: ctx.user.id,
        categoryId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  },
);

// ============================================
// GET LOCATION ATTRIBUTES
// ============================================

interface GoogleLocationAttributesResponse {
  attributes?: LocationAttribute[];
}

const getLocationAttributesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getLocationAttributesAction = createSafeAction(
  getLocationAttributesSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    try {
      // Verify ownership
      if (
        (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
      ) {
        throw new Error(
          "Location not found or you don't have permission to access it.",
        );
      }

      // Get the location's Google location ID
      const locationData = await ctx.db
        .select({
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (locationData.length === 0) {
        throw new Error("Location not found");
      }

      const location = locationData[0];

      // Get Google account
      const googleAccount = await ctx.db
        .select({
          id: googleAccounts.id,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, location.accountId))
        .limit(1);

      if (googleAccount.length === 0) {
        throw new Error("Google account not found");
      }

      const account = googleAccount[0];
      const accessToken = await getValidAccessToken(ctx.db, account);

      if ((accessToken ?? "").trim() === "") {
        throw new Error("Failed to get access token");
      }

      // Call Google API to get location attributes
      // GET https://mybusinessbusinessinformation.googleapis.com/v1/{name}/attributes

      const response = await fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        logError("❌ [Get Location Attributes] API error", {
          userId: ctx.user.id,
          locationId: input.locationId,
          status: response.status,
          error: errorText,
          requestId: ctx.requestId,
        });
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as GoogleLocationAttributesResponse;
      const attributes: LocationAttribute[] = data.attributes || [];

      const _duration = Date.now() - startTime;

      return { attributes };
    } catch (error) {
      const _duration = Date.now() - startTime;
      logError("❌ [Get Location Attributes] Failed", {
        userId: ctx.user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ATTRIBUTE ACTIONS (With Ownership Verification)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ownership Chain: User → GoogleAccount → Location
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Get Grouped Attributes Schema
 */
const getGroupedAttributesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  categoryId: z.string().min(1, "Category ID is required"),
  regionCode: z.string().optional(),
  languageCode: z.string().default("en"),
});

/**
 * Get Grouped Attributes (Safe Action)
 *
 * Fetches available attributes for a category and combines with location's current values
 */
export const getGroupedAttributes = createSafeAction(
  getGroupedAttributesSchema,
  async (input, ctx) => {
    // Ensure user owns the location before proceeding
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error(
        "Location not found or you don't have permission to access it.",
      );
    }

    const [locationRecord] = await ctx.db
      .select({
        address: locations.address,
        attributes: locations.attributes,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    const regionCode =
      input.regionCode && input.regionCode !== "AE"
        ? input.regionCode
        : getAddressRegionCode(locationRecord?.address);

    // Fetch both available attributes and current location attributes in parallel
    const [availableResult, locationResult] = await Promise.all([
      getAvailableAttributesAction({
        categoryId: input.categoryId,
        locationId: input.locationId,
        regionCode,
        languageCode: input.languageCode,
      }),
      getLocationAttributesAction({ locationId: input.locationId }).catch(
        (err) => ({
          success: false as const,
          error: err instanceof Error ? err.message : String(err),
        }),
      ),
    ]);

    if (
      availableResult.success !== true ||
      availableResult.data?.attributes === undefined
    ) {
      throw new Error(
        (availableResult.error ?? "").trim() !== ""
          ? (availableResult.error as string)
          : "Failed to fetch available attributes",
      );
    }

    const availableAttributes = availableResult.data.attributes;
    let isStale = false;
    let locationAttributes: LocationAttribute[];

    if (
      locationResult.success === true &&
      locationResult.data?.attributes !== undefined
    ) {
      locationAttributes = locationResult.data.attributes;
      try {
        await ctx.db
          .update(locations)
          .set({
            attributes: locationAttributes,
            attributesSyncedAt: new Date(),
          })
          .where(eq(locations.id, input.locationId));
      } catch (dbError) {
        logWarn(`Failed to cache attributes for location ${input.locationId}`, { error: String(dbError) });
      }
    } else {
      if (
        locationRecord?.attributes &&
        Array.isArray(locationRecord.attributes)
      ) {
        locationAttributes = locationRecord.attributes;
        isStale = true;
      } else {
        throw new Error(
          (locationResult.error ?? "").trim() !== ""
            ? (locationResult.error as string)
            : "Failed to fetch location attributes",
        );
      }
    }

    // Create a map of location attributes by ID
    const locationAttrMap = new Map<string, LocationAttribute>();
    for (const attr of locationAttributes) {
      let attrId = attr.name;
      if (attrId.startsWith("attributes/")) {
        attrId = attrId.replace("attributes/", "");
      } else if (attrId.includes("/")) {
        const parts = attrId.split("/");
        attrId = parts[parts.length - 1];
      }
      locationAttrMap.set(attrId, attr);
    }

    const groupsMap = new Map<string, AttributeGroup>();

    for (const metadata of availableAttributes) {
      if ((metadata.deprecated ?? false) === true) continue;

      const groupName =
        (metadata.groupDisplayName ?? "").trim() !== ""
          ? (metadata.groupDisplayName ?? "Other")
          : "Other";

      if (groupsMap.has(groupName) !== true) {
        groupsMap.set(groupName, {
          groupName,
          attributes: [],
        });
      }

      const group = groupsMap.get(groupName);
      if (group === undefined || group === null) continue;

      const matchedValue =
        locationAttrMap.get(metadata.attributeId ?? "") ?? null;
      group.attributes.push({
        metadata,
        value: matchedValue,
      });
    }

    const groups = Array.from(groupsMap.values()).sort(
      (a: AttributeGroup, b: AttributeGroup) =>
        a.groupName.localeCompare(b.groupName),
    );

    const result: { groups: AttributeGroup[]; stale?: boolean } = {
      groups,
      ...(isStale ? { stale: true } : {}),
    };

    return result;
  },
);

function parseGoogleBadRequestDetail(errorText: string): string {
  try {
    const parsed = JSON.parse(errorText) as {
      error?: {
        message?: string;
        details?: Array<{
          fieldViolations?: Array<{
            description?: string;
          }>;
        }>;
      };
    };

    const details = parsed?.error?.details;
    if (Array.isArray(details)) {
      for (const item of details) {
        if (Array.isArray(item?.fieldViolations)) {
          for (const violation of item.fieldViolations) {
            if (
              typeof violation?.description === "string" &&
              violation.description.trim().length > 0
            ) {
              return violation.description.trim();
            }
          }
        }
      }
    }

    if (
      typeof parsed?.error?.message === "string" &&
      parsed.error.message.trim().length > 0
    ) {
      return parsed.error.message.trim();
    }
  } catch {
    // Non-JSON response
  }

  return errorText.trim().length > 0 ? errorText.trim() : "Invalid request";
}

/**
 * Attribute Item Schema
 */
const attributeItemSchema = z
  .object({
    name: z.string().min(1, "Attribute name is required"),
    valueType: z.enum(["BOOL", "ENUM", "REPEATED_ENUM", "URL"]),
    // BOOL and ENUM use values array - accepts native booleans and strings
    values: z.array(z.union([z.string(), z.boolean()])).optional(),
    // REPEATED_ENUM uses repeatedEnumValue
    repeatedEnumValue: z
      .object({
        setValues: z.array(z.string()).optional(),
        unsetValues: z.array(z.string()).optional(),
      })
      .optional(),
    // URL uses uriValues
    uriValues: z
      .array(
        z.object({
          uri: z.string().refine(
            (val) => {
              try {
                const url = new URL(val);
                return url.protocol === "http:" || url.protocol === "https:";
              } catch {
                return false;
              }
            },
            { message: "Must be a valid HTTP or HTTPS URL" },
          ),
        }),
      )
      .optional(),
    unset: z.boolean().optional(),
  })
  .refine(
    (attr) => {
      if (attr.unset === true) {
        return true;
      }
      // Validate that the correct field is set based on valueType
      if (attr.valueType === "BOOL" || attr.valueType === "ENUM") {
        return attr.values !== undefined && attr.values.length > 0;
      }
      if (attr.valueType === "REPEATED_ENUM") {
        return attr.repeatedEnumValue !== undefined;
      }
      if (attr.valueType === "URL") {
        return attr.uriValues !== undefined && attr.uriValues.length > 0;
      }
      return false;
    },
    {
      message:
        "Attribute value must match its valueType (BOOL/ENUM use values, REPEATED_ENUM uses repeatedEnumValue, URL uses uriValues)",
    },
  );

/**
 * Update Location Attributes Schema
 *
 * Handles complex attribute value types: BOOL, ENUM, REPEATED_ENUM, URL
 */
const updateLocationAttributesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  attributes: z.array(attributeItemSchema),
});

/**
 * Update Location Attributes (Safe Action)
 *
 * Updates location attributes on Google Business Profile with ownership verification
 */
export const updateLocationAttributes = createSafeAction(
  updateLocationAttributesSchema,
  async (input, ctx) => {
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error(
        "Location not found or you don't have permission to update it.",
      );
    }

    // Step 2: Verify location ownership and get Google location ID
    const locationData = await ctx.db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (locationData.length === 0) {
      throw new Error(
        "Location not found or you don't have permission to update it.",
      );
    }

    const location = locationData[0];
    const account = await getGoogleAccountForLocation(ctx.db, input.locationId);

    // Step 3: Get valid access token
    const accessToken = await getValidAccessToken(ctx.db, account);

    if ((accessToken ?? "").trim() === "") {
      throw new Error(
        "Invalid access token. Please reconnect your Google account.",
      );
    }

    // Step 4: Build patch payload and attributeMask
    const patch = buildAttributesPatch(input.attributes);

    const response = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes?attributeMask=${encodeURIComponent(patch.attributeMask)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `${location.googleLocationId}/attributes`,
          attributes: patch.body.attributes,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      logError("Failed to update location attributes:", errorText);

      // Handle specific Google API errors
      if (response.status === 401) {
        throw new Error(
          "Your Google connection expired. Reconnect Google in Settings.",
        );
      } else if (response.status === 400) {
        const detail = parseGoogleBadRequestDetail(errorText);
        throw new Error(`Google didn't accept: ${detail}`);
      } else if (response.status === 404) {
        throw new Error(
          "Attribute not found. This attribute may not be available for your business category.",
        );
      } else if (response.status === 403) {
        throw new Error(
          "Permission denied. Please reconnect your Google account.",
        );
      }

      throw new Error(`Failed to update attributes: ${response.status}`);
    }

    // Re-read attributes from Google and store them (ignore failure of this refresh)
    try {
      const refreshResponse = await fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );
      if (refreshResponse.ok) {
        const refreshedData =
          (await refreshResponse.json()) as GoogleLocationAttributesResponse;
        const refreshedAttributes: LocationAttribute[] =
          refreshedData.attributes || [];
        await ctx.db
          .update(locations)
          .set({
            attributes: refreshedAttributes,
            attributesSyncedAt: new Date(),
          })
          .where(eq(locations.id, input.locationId));
      }
    } catch {
      // Ignore refresh failure per contract
    }

    revalidatePath(`/dashboard/locations/${input.locationId}/attributes`);
    revalidatePath(`/dashboard/locations/${input.locationId}/overview`);
    revalidatePath(`/dashboard/locations/${input.locationId}/audit`);
    revalidatePath(`/dashboard/locations/${input.locationId}/profile`);

    return {
      success: true,
      message: "Attributes updated successfully!",
      updatedCount: input.attributes.length,
    };
  },
);

/**
 * Get Google Suggested Attributes Schema
 */
const getGoogleSuggestedAttributesSchema = z.object({
  locationId: z.string().min(1, "Location ID is required"),
  languageCode: z.enum(["en", "ar"]).optional(),
});

/**
 * Get Google Suggested Attributes (Safe Action)
 *
 * Surfaces attribute values Google changed itself (from customer suggestions)
 * via Business Information v1 attributes:getGoogleUpdated.
 */
export const getGoogleSuggestedAttributes = createSafeAction(
  getGoogleSuggestedAttributesSchema,
  async (input, ctx) => {
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error(
        "Location not found or you don't have permission to access it.",
      );
    }

    const [locationRecord] = await ctx.db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
        primaryCategoryId: locations.primaryCategoryId,
        address: locations.address,
        attributes: locations.attributes,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (
      locationRecord === undefined ||
      locationRecord.accountId === null ||
      locationRecord.accountId === undefined
    ) {
      throw new Error("Location not found");
    }

    const account = await getGoogleAccountForLocation(ctx.db, input.locationId);
    const accessToken = await getValidAccessToken(ctx.db, account);

    if (accessToken === null || accessToken.trim() === "") {
      throw new Error(
        "Your Google connection expired. Reconnect Google in Settings.",
      );
    }

    // Call Google API for Google-updated attributes
    // GET https://mybusinessbusinessinformation.googleapis.com/v1/{googleLocationId}/attributes:getGoogleUpdated
    const response = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${locationRecord.googleLocationId}/attributes:getGoogleUpdated`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (response.status === 401) {
      throw new Error(
        "Your Google connection expired. Reconnect Google in Settings.",
      );
    }

    if (response.status === 404) {
      return { suggestions: [] };
    }

    if (!response.ok) {
      const errorText = await response.text();
      logError("❌ [Get Google Suggested Attributes] API error", {
        userId: ctx.user.id,
        locationId: input.locationId,
        status: response.status,
        error: errorText,
        requestId: ctx.requestId,
      });
      throw new Error(`Google API error: ${response.status}`);
    }

    const data = (await response.json().catch(() => ({}))) as {
      attributes?: LocationAttribute[];
    };
    const googleAttributes = data.attributes ?? [];

    if (googleAttributes.length === 0) {
      return { suggestions: [] };
    }

    let currentAttributes: LocationAttribute[] =
      locationRecord.attributes ?? [];

    if (
      locationRecord.attributes === null ||
      locationRecord.attributes === undefined
    ) {
      try {
        const currentResponse = await fetch(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${locationRecord.googleLocationId}/attributes`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        if (currentResponse.ok) {
          const currentData = (await currentResponse.json()) as {
            attributes?: LocationAttribute[];
          };
          currentAttributes = currentData.attributes ?? [];
          await ctx.db
            .update(locations)
            .set({
              attributes: currentAttributes,
              attributesSyncedAt: new Date(),
            })
            .where(eq(locations.id, input.locationId));
        }
      } catch {
        // Fall back to empty array if fetch fails
      }
    }

    const rawDiffs = diffAttributes(currentAttributes, googleAttributes).filter(
      isGoogleSuggestion,
    );
    if (rawDiffs.length === 0) {
      return { suggestions: [] };
    }

    const socialIds = new Set<string>(Object.values(SOCIAL_ATTRIBUTE_IDS));
    const diffs = rawDiffs.filter((diff) => !socialIds.has(diff.attributeId));
    if (diffs.length === 0) {
      return { suggestions: [] };
    }

    const regionCode = getAddressRegionCode(locationRecord.address) || "AE";
    const metadataMap = new Map<string, AttributeMetadata>();

    if (
      locationRecord.primaryCategoryId &&
      locationRecord.primaryCategoryId.trim() !== ""
    ) {
      try {
        const metadataList = await getCachedCategoryAttributes(
          locationRecord.primaryCategoryId,
          regionCode,
          input.languageCode ?? "en",
          accessToken,
        );
        for (const meta of metadataList) {
          metadataMap.set(meta.attributeId, meta);
        }
      } catch (metaErr) {
        logWarn(`Failed to fetch cached category attributes for suggestions`, { error: String(metaErr) });
      }
    }

    const suggestions: SuggestedAttribute[] = diffs.map((diff) => {
      const meta = metadataMap.get(diff.attributeId);
      return {
        attributeId: diff.attributeId,
        displayName:
          (meta?.displayName ?? "").trim() !== ""
            ? meta!.displayName
            : diff.attributeId,
        groupDisplayName:
          (meta?.groupDisplayName ?? "").trim() !== ""
            ? meta!.groupDisplayName
            : "Other",
        valueType:
          meta?.valueType ??
          diff.google?.valueType ??
          diff.current?.valueType ??
          "BOOL",
        ...(meta?.valueMetadata !== undefined
          ? { valueMetadata: meta.valueMetadata }
          : {}),
        current: diff.current,
        google: diff.google,
      };
    });

    return { suggestions };
  },
);
