/**
 * Media Storage Utility
 *
 * Handles downloading images from Google CDN and uploading them to Supabase Storage.
 * This avoids rate limiting issues from Google's CDN (lh3.googleusercontent.com).
 *
 * Bucket Structure:
 * location-media/
 * └── {locationId}/
 *     ├── logo.jpg
 *     ├── cover.jpg
 *     └── gallery/
 *         ├── {mediaId}.jpg
 *         └── ...
 */

import { createServiceRoleClient } from "./server";
import { logError } from "@/lib/logger";

const BUCKET_NAME = "location-media";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Download image from URL and return as buffer
 */
async function downloadImage(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url, {
      headers: {
        // Use a standard user agent to avoid blocks
        "User-Agent":
          "Mozilla/5.0 (compatible; NNH-AI-Studio/1.0; +https://nnh.ae)",
      },
    });

    if (!response.ok) {
      logError(`Failed to download image: ${response.status} ${url}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    logError(`Error downloading image from ${url}:`, error);
    return null;
  }
}

/**
 * Get content type from URL or default to jpeg
 */
function getContentType(url: string): string {
  const lowercaseUrl = url.toLowerCase();
  if (lowercaseUrl.includes(".png")) return "image/png";
  if (lowercaseUrl.includes(".gif")) return "image/gif";
  if (lowercaseUrl.includes(".webp")) return "image/webp";
  if (lowercaseUrl.includes(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

/**
 * Get file extension from content type
 */
function getExtension(contentType: string): string {
  switch (contentType) {
    case "image/png":
      return "png";
    case "image/gif":
      return "gif";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    default:
      return "jpg";
  }
}

/**
 * Upload a logo image to Supabase Storage
 */
export async function uploadLogoToStorage(
  locationId: string,
  googleUrl: string,
): Promise<UploadResult> {
  const imageBuffer = await downloadImage(googleUrl);
  if (!imageBuffer) {
    return { success: false, error: "Failed to download logo from Google" };
  }

  const contentType = getContentType(googleUrl);
  const extension = getExtension(contentType);
  const filePath = `${locationId}/logo.${extension}`;

  try {
    const supabase = createServiceRoleClient();

    // Upload with upsert to replace existing
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, imageBuffer, {
        contentType,
        upsert: true,
        cacheControl: "86400", // 24 hours cache
      });

    if (error) {
      logError("Error uploading logo to storage:", error);
      return { success: false, error: error.message };
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error) {
    logError("Error in uploadLogoToStorage:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Upload a cover image to Supabase Storage
 */
export async function uploadCoverToStorage(
  locationId: string,
  googleUrl: string,
): Promise<UploadResult> {
  const imageBuffer = await downloadImage(googleUrl);
  if (!imageBuffer) {
    return { success: false, error: "Failed to download cover from Google" };
  }

  const contentType = getContentType(googleUrl);
  const extension = getExtension(contentType);
  const filePath = `${locationId}/cover.${extension}`;

  try {
    const supabase = createServiceRoleClient();

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, imageBuffer, {
        contentType,
        upsert: true,
        cacheControl: "86400",
      });

    if (error) {
      logError("Error uploading cover to storage:", error);
      return { success: false, error: error.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error) {
    logError("Error in uploadCoverToStorage:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Upload a gallery media item to Supabase Storage
 */
export async function uploadMediaToStorage(
  locationId: string,
  mediaId: string,
  googleUrl: string,
): Promise<UploadResult> {
  const imageBuffer = await downloadImage(googleUrl);
  if (!imageBuffer) {
    return { success: false, error: "Failed to download media from Google" };
  }

  const contentType = getContentType(googleUrl);
  const extension = getExtension(contentType);
  // Use a sanitized version of mediaId (remove special chars)
  const sanitizedMediaId = mediaId.replace(/[^a-zA-Z0-9-_]/g, "_");
  const filePath = `${locationId}/gallery/${sanitizedMediaId}.${extension}`;

  try {
    const supabase = createServiceRoleClient();

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, imageBuffer, {
        contentType,
        upsert: true,
        cacheControl: "86400",
      });

    if (error) {
      logError("Error uploading media to storage:", error);
      return { success: false, error: error.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error) {
    logError("Error in uploadMediaToStorage:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Batch upload multiple media items
 * Returns a map of googleMediaId -> supabaseUrl
 */
export async function batchUploadMediaToStorage(
  locationId: string,
  items: Array<{ mediaId: string; googleUrl: string }>,
): Promise<Map<string, string>> {
  const results = new Map<string, string>();

  // Process in batches of 5 to avoid overwhelming the API
  const batchSize = 5;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);

    const uploadPromises = batch.map(async (item) => {
      const result = await uploadMediaToStorage(
        locationId,
        item.mediaId,
        item.googleUrl,
      );
      if (
        result.success &&
        result.url !== undefined &&
        result.url !== null &&
        result.url !== ""
      ) {
        return { mediaId: item.mediaId, url: result.url };
      }
      return null;
    });

    const batchResults = await Promise.all(uploadPromises);

    for (const result of batchResults) {
      if (result) {
        results.set(result.mediaId, result.url);
      }
    }

    // Small delay between batches
    if (i + batchSize < items.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  return results;
}

/**
 * Delete media from storage (cleanup orphaned files)
 */
export async function deleteMediaFromStorage(
  locationId: string,
  mediaId: string,
): Promise<boolean> {
  try {
    const supabase = createServiceRoleClient();
    const sanitizedMediaId = mediaId.replace(/[^a-zA-Z0-9-_]/g, "_");

    // Try common extensions
    const extensions = ["jpg", "png", "gif", "webp"];
    for (const ext of extensions) {
      const filePath = `${locationId}/gallery/${sanitizedMediaId}.${ext}`;
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    }

    return true;
  } catch (error) {
    logError("Error deleting media from storage:", error);
    return false;
  }
}

/**
 * Get the public URL for a stored media item
 */
export function getStoragePublicUrl(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${path}`;
}
