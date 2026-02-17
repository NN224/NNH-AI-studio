// lib/validations/media.ts
// Google Business Profile Media Requirements

// ============================================================================
// Constants - Google Business Profile Requirements
// ============================================================================

import { logError } from "@/lib/logger";

export const MEDIA_REQUIREMENTS = {
  video: {
    maxDurationSeconds: 30,
    maxSizeBytes: 50 * 1024 * 1024, // 50 MB (Supabase Storage limit)
    minResolution: { width: 480, height: 270 }, // 480p minimum (Google accepts lower quality)
    allowedMimeTypes: ["video/mp4", "video/quicktime"], // MP4, MOV
    allowedExtensions: [".mp4", ".mov"],
  },
  photo: {
    minSizeBytes: 10 * 1024, // 10 KB
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: ["image/jpeg", "image/png"],
    allowedExtensions: [".jpg", ".jpeg", ".png"],
    recommendedResolution: { width: 720, height: 720 },
  },
} as const;

// ============================================================================
// Types
// ============================================================================

export interface MediaValidationError {
  code:
    | "FILE_TOO_LARGE"
    | "FILE_TOO_SMALL"
    | "INVALID_FORMAT"
    | "VIDEO_TOO_LONG"
    | "VIDEO_LOW_RESOLUTION"
    | "UNKNOWN_ERROR";
  message: string;
  details?: {
    actual?: number | string;
    limit?: number | string;
  };
}

export interface MediaValidationResult {
  valid: boolean;
  errors: MediaValidationError[];
  metadata?: {
    duration?: number;
    width?: number;
    height?: number;
    size: number;
    type: string;
  };
}

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Validate a photo file against Google Business Profile requirements
 */
export function validatePhoto(file: File): MediaValidationResult {
  const errors: MediaValidationError[] = [];
  const { photo } = MEDIA_REQUIREMENTS;

  // Check file type
  if (!(photo.allowedMimeTypes as readonly string[]).includes(file.type)) {
    errors.push({
      code: "INVALID_FORMAT",
      message: `Unsupported format. Allowed: JPG, PNG`,
      details: { actual: file.type },
    });
  }

  // Check file size
  if (file.size < photo.minSizeBytes) {
    errors.push({
      code: "FILE_TOO_SMALL",
      message: `Image too small. Minimum: 10 KB`,
      details: {
        actual: formatBytes(file.size),
        limit: "10 KB",
      },
    });
  }

  if (file.size > photo.maxSizeBytes) {
    errors.push({
      code: "FILE_TOO_LARGE",
      message: `Image too large. Maximum: 5 MB`,
      details: {
        actual: formatBytes(file.size),
        limit: "5 MB",
      },
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    metadata: {
      size: file.size,
      type: file.type,
    },
  };
}

/**
 * Validate a video file against Google Business Profile requirements
 * Note: Duration and resolution validation is async as it requires loading the video
 */
export async function validateVideo(
  file: File,
): Promise<MediaValidationResult> {
  const errors: MediaValidationError[] = [];
  const { video } = MEDIA_REQUIREMENTS;

  // Check file type
  if (!(video.allowedMimeTypes as readonly string[]).includes(file.type)) {
    errors.push({
      code: "INVALID_FORMAT",
      message: `Unsupported format. Allowed: MP4, MOV`,
      details: { actual: file.type },
    });
  }

  // Check file size
  if (file.size > video.maxSizeBytes) {
    errors.push({
      code: "FILE_TOO_LARGE",
      message: `Video too large. Maximum: 50 MB`,
      details: {
        actual: formatBytes(file.size),
        limit: "50 MB",
      },
    });
  }

  // Get video metadata (duration, resolution)
  let metadata: MediaValidationResult["metadata"] = {
    size: file.size,
    type: file.type,
  };

  try {
    const videoMetadata = await getVideoMetadata(file);
    metadata = { ...metadata, ...videoMetadata };

    // Check duration (CRITICAL for Google)
    if (videoMetadata.duration > video.maxDurationSeconds) {
      errors.push({
        code: "VIDEO_TOO_LONG",
        message: `Video too long. Maximum: 30 seconds`,
        details: {
          actual: `${Math.round(videoMetadata.duration)}s`,
          limit: "30s",
        },
      });
    }

    // Check resolution (very lenient - Google accepts most mobile videos)
    if (
      videoMetadata.width < video.minResolution.width ||
      videoMetadata.height < video.minResolution.height
    ) {
      errors.push({
        code: "VIDEO_LOW_RESOLUTION",
        message: `Video resolution too low. Minimum: 480×270`,
        details: {
          actual: `${videoMetadata.width}×${videoMetadata.height}`,
          limit: "480×270",
        },
      });
    }
  } catch (error) {
    logError("Failed to read video metadata:", error);
    // Don't fail validation if we can't read metadata - Google will catch it
  }

  return {
    valid: errors.length === 0,
    errors,
    metadata,
  };
}

/**
 * Validate any media file (auto-detects type)
 */
export async function validateMediaFile(
  file: File,
): Promise<MediaValidationResult> {
  if (file.type.startsWith("video/")) {
    return validateVideo(file);
  } else if (file.type.startsWith("image/")) {
    return validatePhoto(file);
  }

  return {
    valid: false,
    errors: [
      {
        code: "INVALID_FORMAT",
        message: `Unsupported file type. Allowed: JPG, PNG, MP4, MOV`,
        details: { actual: file.type },
      },
    ],
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get video metadata (duration, width, height) using HTML5 video element
 */
function getVideoMetadata(
  file: File,
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";

    const objectUrl = URL.createObjectURL(file);

    video.onloadedmetadata = (): void => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    };

    video.onerror = (): void => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load video metadata"));
    };

    // Timeout after 10 seconds
    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Video metadata loading timeout"));
    }, 10000);

    video.src = objectUrl;
  });
}

/**
 * Format bytes to human readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

/**
 * Get accepted file types for dropzone
 */
export function getAcceptedFileTypes(): Record<string, string[]> {
  return {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "video/mp4": [".mp4"],
    "video/quicktime": [".mov"],
  };
}

/**
 * Get max file size (use larger of photo/video)
 */
export function getMaxFileSize(): number {
  return MEDIA_REQUIREMENTS.video.maxSizeBytes; // 75 MB
}
