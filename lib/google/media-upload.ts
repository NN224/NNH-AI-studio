import "server-only";
import { googleFetch } from "./google-fetch";

export type GoogleMediaCategory =
  | "COVER"
  | "LOGO"
  | "ADDITIONAL"
  | "INTERIOR"
  | "EXTERIOR"
  | "FOOD_AND_DRINK"
  | "MENU"
  | "AT_WORK"
  | "TEAMS";

interface StartMediaUploadResponse {
  resourceName: string;
}

export interface GoogleCreatedMediaItem {
  name: string;
  mediaFormat?: string;
  googleUrl?: string;
  thumbnailUrl?: string;
  locationAssociation?: {
    category?: string;
  };
  createTime?: string;
  dimensions?: {
    widthPixels?: number;
    heightPixels?: number;
  };
}

interface DeleteGoogleMediaResponse {
  success: boolean;
  name: string;
  notFound?: boolean;
}

/**
 * Extracts and formats Google API error details with status code.
 */
async function formatGoogleApiError(
  response: Response,
  actionLabel: string,
): Promise<string> {
  let detail = `${response.status} ${response.statusText}`;
  try {
    const errorJson = (await response.json()) as {
      error?: { message?: string; status?: string };
    };
    if (errorJson?.error?.message) {
      detail = `${errorJson.error.message} (${response.status} ${errorJson.error.status ?? response.statusText})`;
    }
  } catch {
    // Body is not JSON
  }
  return `${actionLabel} failed: ${detail}`;
}

/**
 * Step (a): Start a media upload session with Google My Business v4 API.
 * POST https://mybusiness.googleapis.com/v4/{accounts/A}/{locations/L}/media:startUpload -> { resourceName }
 */
export async function startGoogleMediaUpload(
  locationResourceName: string,
  accessToken: string,
): Promise<StartMediaUploadResponse> {
  const cleanLocation = locationResourceName.replace(/^\/+/, "");
  const url = `https://mybusiness.googleapis.com/v4/${cleanLocation}/media:startUpload`;

  const response = await googleFetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });

  if (!response.ok) {
    const errorMsg = await formatGoogleApiError(response, "Google startUpload");
    throw new Error(errorMsg);
  }

  const data = (await response.json()) as { resourceName?: string };
  if (!data.resourceName) {
    throw new Error(
      "Google startUpload returned success but missing resourceName",
    );
  }

  return { resourceName: data.resourceName };
}

/**
 * Step (b): Upload image binary bytes to Google upload endpoint.
 * POST https://mybusiness.googleapis.com/upload/v1/media/{resourceName}?upload_type=media
 */
export async function uploadGoogleMediaBytes(
  resourceName: string,
  bytes: Buffer | Uint8Array,
  mimeType: string,
  accessToken: string,
): Promise<void> {
  const cleanResource = resourceName.replace(/^\/+/, "");
  const url = `https://mybusiness.googleapis.com/upload/v1/media/${cleanResource}?upload_type=media`;

  const response = await googleFetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": mimeType,
    },
    body: new Uint8Array(bytes),
  });

  if (!response.ok) {
    const errorMsg = await formatGoogleApiError(
      response,
      "Google media bytes upload",
    );
    throw new Error(errorMsg);
  }
}

/**
 * Step (c): Register the uploaded media item with the location.
 * POST https://mybusiness.googleapis.com/v4/{accounts/A}/{locations/L}/media
 * body: { mediaFormat: "PHOTO", locationAssociation: { category }, dataRef: { resourceName } }
 */
export async function createGoogleMediaItem(
  locationResourceName: string,
  dataRefResourceName: string,
  category: GoogleMediaCategory,
  accessToken: string,
  description?: string,
): Promise<GoogleCreatedMediaItem> {
  // Google only accepts a description at creation time and never for covers.
  const trimmedDescription = description?.trim() ?? "";
  const includeDescription = trimmedDescription !== "" && category !== "COVER";
  const cleanLocation = locationResourceName.replace(/^\/+/, "");
  const url = `https://mybusiness.googleapis.com/v4/${cleanLocation}/media`;

  const response = await googleFetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mediaFormat: "PHOTO",
      locationAssociation: {
        category,
      },
      ...(includeDescription ? { description: trimmedDescription } : {}),
      dataRef: {
        resourceName: dataRefResourceName,
      },
    }),
  });

  if (!response.ok) {
    const errorMsg = await formatGoogleApiError(
      response,
      "Google create media item",
    );
    throw new Error(errorMsg);
  }

  const created = (await response.json()) as GoogleCreatedMediaItem;
  return created;
}

/**
 * Delete a media item from Google My Business v4 API.
 * DELETE https://mybusiness.googleapis.com/v4/{name}
 */
export async function deleteGoogleMedia(
  name: string,
  accessToken: string,
): Promise<DeleteGoogleMediaResponse> {
  const cleanName = name.replace(/^\/+/, "");
  const url = `https://mybusiness.googleapis.com/v4/${cleanName}`;

  const response = await googleFetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  // Treat 404 as already deleted
  if (response.status === 404) {
    return {
      success: true,
      name: cleanName,
      notFound: true,
    };
  }

  if (!response.ok) {
    const errorMsg = await formatGoogleApiError(
      response,
      "Google delete media",
    );
    throw new Error(errorMsg);
  }

  return {
    success: true,
    name: cleanName,
  };
}
