"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { createSafeAction } from "@/lib/safe-action";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/lib/db/schema";
import { logError } from "@/lib/logger";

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
  regionCode: z.string().default("AE"),
  languageCode: z.string().default("en"),
});

const getAvailableAttributesAction = createSafeAction(
  getAvailableAttributesSchema,
  async (input, ctx) => {
    const startTime = Date.now();
    const { categoryId, locationId, regionCode, languageCode } = input;

    try {
      let account: GoogleAccountAccessRecord | null = null;

      if (locationId !== undefined) {
        if ((await ctx.helpers.verifyLocationOwnership(locationId)) !== true) {
          throw new Error(
            "Location not found or you don't have permission to access it.",
          );
        }

        account = await getGoogleAccountForLocation(ctx.db, locationId);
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

      const accessToken = await getValidAccessToken(ctx.db, account);

      if ((accessToken ?? "").trim() === "") {
        throw new Error("Failed to get access token");
      }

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
        logError("❌ [Get Available Attributes] API error", {
          userId: ctx.user.id,
          status: response.status,
          error: errorText,
          requestId: ctx.requestId,
        });
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as GoogleAttributeResponse;

      const attributes: AttributeMetadata[] = (
        data.attributeMetadata ?? []
      ).map((attr) => {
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
  regionCode: z.string().default("AE"),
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

    // Fetch both available attributes and current location attributes in parallel
    const [availableResult, locationResult] = await Promise.all([
      getAvailableAttributesAction({
        categoryId: input.categoryId,
        locationId: input.locationId,
        regionCode: input.regionCode,
        languageCode: input.languageCode,
      }),
      getLocationAttributesAction({ locationId: input.locationId }),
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

    if (locationResult.success !== true) {
      throw new Error(
        (locationResult.error ?? "").trim() !== ""
          ? (locationResult.error as string)
          : "Failed to fetch location attributes",
      );
    }

    const availableAttributes = availableResult.data.attributes;
    const locationAttributes = locationResult.data?.attributes ?? [];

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

    return { groups };
  },
);

/**
 * Update Location Attributes Schema
 *
 * Handles complex attribute value types: BOOL, ENUM, REPEATED_ENUM, URL
 *
 * CRITICAL: The `name` field in attributes array must be formatted as `attributes/{attributeId}`
 * (e.g., "attributes/has_wifi"), NOT the full location path.
 */
const updateLocationAttributesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  attributes: z.array(
    z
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
              uri: z.string().url("Invalid URL format"),
            }),
          )
          .optional(),
      })
      .refine(
        (attr) => {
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
      ),
  ),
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

    // Step 4: Call Google API to update location attributes
    // CRITICAL: The `name` field inside the attributes array MUST be formatted as
    // `attributes/{attributeId}` (e.g., "attributes/has_wifi"), NOT the full location path.
    // The location path is only used in the request URL and top-level `name` field.
    const transformedAttributes = input.attributes.map((attr) => {
      // Extract just the attribute ID from any format:
      // - "pay_credit_card_types_accepted"
      // - "attributes/pay_credit_card_types_accepted"
      // - "locations/{anyId}/attributes/pay_credit_card_types_accepted"
      let attrId = attr.name;
      if (attrId.includes("/attributes/")) {
        attrId = attrId.split("/attributes/").pop() ?? attrId;
      } else if (attrId.startsWith("attributes/")) {
        attrId = attrId.replace("attributes/", "");
      }

      // CRITICAL: Build correct attribute name as metadata ID format: "attributes/{attributeId}"
      // This is what Google API expects inside the attributes array
      return {
        ...attr,
        name: `attributes/${attrId}`,
        // Ensure values are passed as-is (schema already accepts booleans)
        values: attr.values,
      };
    });

    // CRITICAL: Google API requires `attributeMask` query parameter
    // The mask must be a comma-separated list of attribute names in format: "attributes/{id}"
    const attributeMask = transformedAttributes.map((a) => a.name).join(",");

    const response = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes?attributeMask=${encodeURIComponent(attributeMask)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `${location.googleLocationId}/attributes`,
          attributes: transformedAttributes,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      logError("Failed to update location attributes:", errorText);

      // Handle specific Google API errors
      if (response.status === 404) {
        throw new Error(
          "Attribute not found. This attribute may not be available for your business category.",
        );
      } else if (response.status === 400) {
        throw new Error(
          "Invalid attribute value. Please check your selections and try again.",
        );
      } else if (response.status === 403) {
        throw new Error(
          "Permission denied. Please reconnect your Google account.",
        );
      }

      throw new Error(`Failed to update attributes: ${response.status}`);
    }

    return {
      success: true,
      message: "Attributes updated successfully!",
      updatedCount: input.attributes.length,
    };
  },
);
