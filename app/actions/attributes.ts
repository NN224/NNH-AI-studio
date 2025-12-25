"use server";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client } from "@/lib/google/auth";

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

export async function getAvailableAttributesAction(
  categoryId: string,
  regionCode: string = "AE"
): Promise<{
  success: boolean;
  attributes?: AttributeMetadata[];
  error?: string;
}> {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Not authenticated" };
    }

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
      return { success: false, error: "No Google account connected" };
    }

    const account = googleAccount[0];
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      return { success: false, error: "Failed to get access token" };
    }

    // Call Google API to get available attributes
    // GET https://mybusinessbusinessinformation.googleapis.com/v1/attributes
    // categoryName should be in format: "categories/gcid:night_club" or full path
    const categoryName = categoryId.startsWith("categories/") ? categoryId : `categories/${categoryId}`;
    
    const url = new URL("https://mybusinessbusinessinformation.googleapis.com/v1/attributes");
    url.searchParams.set("categoryName", categoryName);
    url.searchParams.set("regionCode", regionCode);
    url.searchParams.set("languageCode", "en");

    console.log("Fetching attributes for:", { categoryName, regionCode, url: url.toString() });

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to fetch available attributes:", response.status, errorText);
      return { success: false, error: `API error: ${response.status} - ${errorText}` };
    }

    const data = await response.json();
    console.log("Available attributes raw sample:", JSON.stringify(data.attributeMetadata?.slice(0, 3), null, 2));
    
    const attributes: AttributeMetadata[] = (data.attributeMetadata || []).map((attr: any) => {
      // The API returns "parent" field like "attributes/has_wifi", we need just "has_wifi"
      let attributeId = attr.parent || attr.attributeId || "";
      if (attributeId.startsWith("attributes/")) {
        attributeId = attributeId.replace("attributes/", "");
      }
      
      return {
        attributeId,
        displayName: attr.displayName,
        groupDisplayName: attr.groupDisplayName,
        valueType: attr.valueType,
        valueMetadata: attr.valueMetadata,
        deprecated: attr.deprecated,
      };
    });

    console.log("Processed attribute IDs sample:", attributes.slice(0, 5).map(a => a.attributeId));

    return { success: true, attributes };
  } catch (error) {
    console.error("Get available attributes error:", error);
    return { success: false, error: "Failed to fetch available attributes" };
  }
}

// ============================================
// GET LOCATION ATTRIBUTES
// ============================================

export async function getLocationAttributesAction(
  locationId: string
): Promise<{
  success: boolean;
  attributes?: LocationAttribute[];
  error?: string;
}> {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Not authenticated" };
    }

    // Get the location's Google location ID
    const locationData = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData.length === 0) {
      return { success: false, error: "Location not found" };
    }

    const location = locationData[0];

    // Get Google account
    const googleAccount = await db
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
      return { success: false, error: "Google account not found" };
    }

    const account = googleAccount[0];
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      return { success: false, error: "Failed to get access token" };
    }

    // Call Google API to get location attributes
    // GET https://mybusinessbusinessinformation.googleapis.com/v1/{name}/attributes
    console.log("Fetching location attributes for:", location.googleLocationId);
    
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
      console.error("Failed to fetch location attributes:", response.status, errorText);
      return { success: false, error: `API error: ${response.status} - ${errorText}` };
    }

    const data = await response.json();
    console.log("Location attributes response:", JSON.stringify(data, null, 2));
    const attributes: LocationAttribute[] = data.attributes || [];

    return { success: true, attributes };
  } catch (error) {
    console.error("Get location attributes error:", error);
    return { success: false, error: "Failed to fetch location attributes" };
  }
}

// ============================================
// UPDATE LOCATION ATTRIBUTES
// ============================================

export async function updateLocationAttributesAction(
  locationId: string,
  attributes: LocationAttribute[]
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Not authenticated" };
    }

    // Get the location's Google location ID
    const locationData = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData.length === 0) {
      return { success: false, error: "Location not found" };
    }

    const location = locationData[0];

    // Get Google account
    const googleAccount = await db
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
      return { success: false, error: "Google account not found" };
    }

    const account = googleAccount[0];
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      return { success: false, error: "Failed to get access token" };
    }

    // Call Google API to update location attributes
    // PATCH https://mybusinessbusinessinformation.googleapis.com/v1/{name}/attributes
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
          attributes,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to update location attributes:", errorText);
      return { success: false, error: `API error: ${response.status}` };
    }

    return { success: true };
  } catch (error) {
    console.error("Update location attributes error:", error);
    return { success: false, error: "Failed to update location attributes" };
  }
}

// ============================================
// GET GROUPED ATTRIBUTES (Combined helper)
// ============================================

export async function getGroupedAttributesAction(
  locationId: string,
  categoryId: string,
  regionCode: string = "AE"
): Promise<{
  success: boolean;
  groups?: AttributeGroup[];
  error?: string;
}> {
  try {
    // Fetch both available attributes and location attributes in parallel
    const [availableResult, locationResult] = await Promise.all([
      getAvailableAttributesAction(categoryId, regionCode),
      getLocationAttributesAction(locationId),
    ]);

    if (!availableResult.success || !availableResult.attributes) {
      return { success: false, error: availableResult.error || "Failed to fetch available attributes" };
    }

    if (!locationResult.success) {
      return { success: false, error: locationResult.error || "Failed to fetch location attributes" };
    }

    const availableAttributes = availableResult.attributes;
    const locationAttributes = locationResult.attributes || [];

    // Create a map of location attributes by ID
    // Location attributes come as: "attributes/has_wifi" -> we need "has_wifi"
    const locationAttrMap = new Map<string, LocationAttribute>();
    for (const attr of locationAttributes) {
      // Format: "attributes/has_wifi" -> extract "has_wifi"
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

    // Group attributes by groupDisplayName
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

    // Convert map to array and sort
    const groups = Array.from(groupsMap.values()).sort((a, b) => 
      a.groupName.localeCompare(b.groupName)
    );

    return { success: true, groups };
  } catch (error) {
    console.error("Get grouped attributes error:", error);
    return { success: false, error: "Failed to fetch grouped attributes" };
  }
}
