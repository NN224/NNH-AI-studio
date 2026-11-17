// lib/google/category-attributes.ts
// Google's attribute catalogue for a category (moved out of app/actions/attributes.ts).
import { unstable_cache } from "next/cache";
import { isDemoAccessToken } from "./demo-responses";
import { googleFetch } from "./google-fetch";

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

  const response = await googleFetch(url.toString(), {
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

/**
 * The catalogue, cached for a day per category, region and language. The cache is shared by
 * every account, so the demo account's catalogue is never read from or written to it.
 */
export function getCachedCategoryAttributes(
  categoryId: string,
  regionCode: string,
  languageCode: string,
  accessToken: string,
): Promise<AttributeMetadata[]> {
  if (isDemoAccessToken(accessToken)) {
    return fetchCategoryAttributesFromGoogle(
      categoryId,
      regionCode,
      languageCode,
      accessToken,
    );
  }
  return unstable_cache(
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
}
