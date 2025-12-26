"use server";

import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { createSafeAction } from "@/lib/safe-action";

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
  values?: string[];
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

// ============================================
// HELPER: Get Valid Access Token
// ============================================

async function getValidAccessToken(
  account: {
    id: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt: Date | null;
  }
): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000;

  if (account.tokenExpiresAt && account.tokenExpiresAt.getTime() - bufferMs < now.getTime()) {
    try {
      const oauth2Client = getOAuth2Client();
      oauth2Client.setCredentials({ refresh_token: account.refreshToken });
      const { credentials } = await oauth2Client.refreshAccessToken();

      if (!credentials.access_token) return null;

      await db
        .update(googleAccounts)
        .set({
          accessToken: credentials.access_token,
          tokenExpiresAt: credentials.expiry_date ? new Date(credentials.expiry_date) : null,
          updatedAt: new Date(),
        })
        .where(eq(googleAccounts.id, account.id));

      return credentials.access_token;
    } catch {
      return null;
    }
  }

  return account.accessToken;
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
  regionCode: z.string().default("AE"),
});

export const getAvailableAttributesAction = createSafeAction(
  getAvailableAttributesSchema,
  async (input, ctx) => {
    const startTime = Date.now();
    const { categoryId, regionCode } = input;

    console.log("\n📋 [Get Available Attributes] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      categoryId,
      regionCode,
      requestId: ctx.requestId,
    });

    try {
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

      const account = googleAccount[0];
      const accessToken = await getValidAccessToken(account);

      if (!accessToken) {
        throw new Error("Failed to get access token");
      }

      // Call Google API to get available attributes
      // GET https://mybusinessbusinessinformation.googleapis.com/v1/attributes
      // categoryName should be in format: "categories/gcid:night_club" or full path
      const categoryName = categoryId.startsWith("categories/") ? categoryId : `categories/${categoryId}`;
      
      const url = new URL("https://mybusinessbusinessinformation.googleapis.com/v1/attributes");
      url.searchParams.set("categoryName", categoryName);
      url.searchParams.set("regionCode", regionCode);
      url.searchParams.set("languageCode", "en");

      console.log("🌐 [Get Available Attributes] Fetching from Google API", {
        userId: ctx.user.id,
        categoryName,
        regionCode,
        url: url.toString(),
        requestId: ctx.requestId,
      });

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ [Get Available Attributes] API error", {
          userId: ctx.user.id,
          status: response.status,
          error: errorText,
          requestId: ctx.requestId,
        });
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as GoogleAttributeResponse;
      
      const attributes: AttributeMetadata[] = (data.attributeMetadata || []).map((attr) => {
        // The API returns "parent" field like "attributes/has_wifi", we need just "has_wifi"
        let attributeId = attr.parent || attr.attributeId || "";
        if (attributeId.startsWith("attributes/")) {
          attributeId = attributeId.replace("attributes/", "");
        }
        
        return {
          attributeId,
          displayName: attr.displayName || "",
          groupDisplayName: attr.groupDisplayName || "",
          valueType: attr.valueType || "BOOL",
          valueMetadata: attr.valueMetadata,
          deprecated: attr.deprecated,
        };
      });

      const duration = Date.now() - startTime;
      console.log("✅ [Get Available Attributes] Success", {
        userId: ctx.user.id,
        categoryId,
        attributeCount: attributes.length,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return { attributes };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Get Available Attributes] Failed", {
        userId: ctx.user.id,
        categoryId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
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

    console.log("\n📋 [Get Location Attributes] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      locationId: input.locationId,
      requestId: ctx.requestId,
    });

    try {
      // Verify ownership
      if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error("Location not found or you don't have permission to access it.");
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
      const accessToken = await getValidAccessToken(account);

      if (!accessToken) {
        throw new Error("Failed to get access token");
      }

      // Call Google API to get location attributes
      // GET https://mybusinessbusinessinformation.googleapis.com/v1/{name}/attributes
      console.log("🌐 [Get Location Attributes] Fetching from Google API", {
        userId: ctx.user.id,
        locationId: input.locationId,
        googleLocationId: location.googleLocationId,
        requestId: ctx.requestId,
      });
      
      const response = await fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ [Get Location Attributes] API error", {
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

      const duration = Date.now() - startTime;
      console.log("✅ [Get Location Attributes] Success", {
        userId: ctx.user.id,
        locationId: input.locationId,
        attributeCount: attributes.length,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return { attributes };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Get Location Attributes] Failed", {
        userId: ctx.user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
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
});

/**
 * Get Grouped Attributes (Safe Action)
 *
 * Fetches available attributes for a category and combines with location's current values
 */
export const getGroupedAttributes = createSafeAction(
  "getGroupedAttributes",
  getGroupedAttributesSchema,
  async (input, user) => {
    // Step 1: Get user's Google account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected. Please connect your account first.");
    }

    const account = googleAccount[0];

    // Step 2: Verify location ownership
    const locationData = await db
      .select({
        id: locations.id,
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, account.id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (locationData.length === 0) {
      throw new Error("Location not found or you don't have permission to access it.");
    }

    // Step 3: Fetch both available attributes and location attributes in parallel
    const [availableResult, locationResult] = await Promise.all([
      getAvailableAttributesAction(input.categoryId, input.regionCode),
      getLocationAttributesAction(input.locationId),
    ]);

    if (!availableResult.success || !availableResult.attributes) {
      throw new Error(availableResult.error || "Failed to fetch available attributes");
    }

    if (!locationResult.success) {
      throw new Error(locationResult.error || "Failed to fetch location attributes");
    }

    const availableAttributes = availableResult.attributes;
    const locationAttributes = locationResult.attributes || [];

    // Step 4: Create a map of location attributes by ID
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

    console.log("=== ATTRIBUTE MATCHING DEBUG ===");
    console.log("Location attributes count:", locationAttributes.length);
    console.log("Location attr map keys (first 5):", Array.from(locationAttrMap.keys()).slice(0, 5));
    console.log("Available attributes count:", availableAttributes.length);
    console.log("Available attr IDs (first 5):", availableAttributes.slice(0, 5).map(a => a.attributeId));

    // Step 5: Group attributes by groupDisplayName
    const groupsMap = new Map<string, AttributeGroup>();

    for (const metadata of availableAttributes) {
      if (metadata.deprecated) continue;

      const groupName = metadata.groupDisplayName || "Other";

      if (!groupsMap.has(groupName)) {
        groupsMap.set(groupName, {
          groupName,
          attributes: [],
        });
      }

      const group = groupsMap.get(groupName)!;
      const matchedValue = locationAttrMap.get(metadata.attributeId);
      if (matchedValue) {
        console.log("MATCHED:", metadata.attributeId);
      }
      group.attributes.push({
        metadata,
        value: matchedValue || null,
      });
    }

    // Step 6: Convert map to array and sort
    const groups = Array.from(groupsMap.values()).sort((a, b) =>
      a.groupName.localeCompare(b.groupName)
    );

    return {
      success: true,
      groups,
    };
  }
);

/**
 * Update Location Attributes Schema
 *
 * Handles complex attribute value types: BOOL, ENUM, REPEATED_ENUM, URL
 */
const updateLocationAttributesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  attributes: z.array(
    z.object({
      name: z.string().min(1, "Attribute name is required"),
      valueType: z.enum(["BOOL", "ENUM", "REPEATED_ENUM", "URL"]),
      // BOOL and ENUM use values array
      values: z.array(z.string()).optional(),
      // REPEATED_ENUM uses repeatedEnumValue
      repeatedEnumValue: z.object({
        setValues: z.array(z.string()).optional(),
        unsetValues: z.array(z.string()).optional(),
      }).optional(),
      // URL uses uriValues
      uriValues: z.array(
        z.object({
          uri: z.string().url("Invalid URL format"),
        })
      ).optional(),
    }).refine((attr) => {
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
    }, {
      message: "Attribute value must match its valueType (BOOL/ENUM use values, REPEATED_ENUM uses repeatedEnumValue, URL uses uriValues)",
    })
  ),
});

/**
 * Update Location Attributes (Safe Action)
 *
 * Updates location attributes on Google Business Profile with ownership verification
 */
export const updateLocationAttributes = createSafeAction(
  "updateLocationAttributes",
  updateLocationAttributesSchema,
  async (input, user) => {
    // Step 1: Get user's Google account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected. Please connect your account first.");
    }

    const account = googleAccount[0];

    // Step 2: Verify location ownership and get Google location ID
    const locationData = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, account.id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (locationData.length === 0) {
      throw new Error("Location not found or you don't have permission to update it.");
    }

    const location = locationData[0];

    // Step 3: Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      throw new Error("Invalid access token. Please reconnect your Google account.");
    }

    // Step 4: Call Google API to update location attributes
    const response = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${location.googleLocationId}/attributes`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `${location.googleLocationId}/attributes`,
          attributes: input.attributes,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to update location attributes:", errorText);

      // Handle specific Google API errors
      if (response.status === 404) {
        throw new Error("Attribute not found. This attribute may not be available for your business category.");
      } else if (response.status === 400) {
        throw new Error("Invalid attribute value. Please check your selections and try again.");
      } else if (response.status === 403) {
        throw new Error("Permission denied. Please reconnect your Google account.");
      }

      throw new Error(`Failed to update attributes: ${response.status}`);
    }

    return {
      success: true,
      message: "Attributes updated successfully!",
      updatedCount: input.attributes.length,
    };
  }
);


