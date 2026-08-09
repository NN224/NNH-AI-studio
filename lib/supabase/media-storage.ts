/**
 * Media Storage Utility
 *
 * Handles downloading images from Google CDN and uploading them to Supabase Storage.
 * This avoids rate limiting issues from Google's CDN (lh3.googleusercontent.com).
 *
 * Only the logo and cover are cached here. Gallery photos are left on
 * Google's CDN — nothing renders them since the Media tab was removed, and
 * copying them was what exhausted the Supabase Free plan's egress quota.
 *
 * Bucket Structure:
 * location-media/
 * └── {locationId}/
 *     ├── logo.jpg
 *     └── cover.jpg
 */

import { createServiceRoleClient } from "./server";
import { logError } from "@/lib/logger";
import { STORAGE_CACHE_CONTROL_SECONDS } from "@/lib/constants";
import { compressDisplayImage } from "@/lib/media/compress-image";

const BUCKET_NAME = "location-media";

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Compress a downloaded image and store it, returning its public URL.
 *
 * Shared by the logo and cover uploads, which differ only in destination
 * path and error wording. Compression is safe here because everything in this
 * module is a local copy of a photo Google already hosts, kept only so the
 * dashboard can render it without hitting Google's CDN rate limits.
 */
async function compressAndUpload(
  filePath: string,
  imageBuffer: Buffer,
  contentType: string,
  errorLabel: string,
): Promise<UploadResult> {
  try {
    const compressed = await compressDisplayImage(imageBuffer, contentType);
    const supabase = createServiceRoleClient();

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, compressed.buffer, {
        contentType: compressed.contentType,
        upsert: true,
        cacheControl: STORAGE_CACHE_CONTROL_SECONDS,
      });

    if (error) {
      logError(`Error uploading ${errorLabel} to storage:`, error);
      return { success: false, error: error.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error) {
    logError(`Error uploading ${errorLabel} to storage:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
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

  return compressAndUpload(filePath, imageBuffer, contentType, "logo");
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

  return compressAndUpload(filePath, imageBuffer, contentType, "cover");
}
