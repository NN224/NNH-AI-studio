import sharp from "sharp";
import { logWarn } from "@/lib/logger";

/**
 * Compression for images we cache purely for display.
 *
 * This is deliberately NOT used for images that get published to Google
 * Business Profile — those are the customer's actual profile photos and must
 * keep their original fidelity. It is used only for our local copies of photos
 * Google already hosts, where the file exists so the dashboard can render it.
 *
 * Motivation: the Supabase Free plan caps storage at 1 GB and egress at 5 GB,
 * and this project hit the egress cap while sitting at 761 MB of storage —
 * 650 MB of which was this display cache.
 */

/**
 * Longest edge, in pixels, kept for a cached display image.
 *
 * The dashboard's largest image slot is well under this, and Next.js resizes
 * again per breakpoint on the way out, so anything larger is bytes nobody sees.
 */
const MAX_EDGE_PX = 1600;

/** Encoder quality. 82 is visually lossless for photos at this scale. */
const QUALITY = 82;

/** Below this, re-encoding tends to cost more bytes than it saves. */
const MIN_BYTES_TO_COMPRESS = 100 * 1024;

export interface CompressedImage {
  buffer: Buffer;
  contentType: string;
  /** True when the returned buffer is the compressed one. */
  wasCompressed: boolean;
}

/**
 * Shrink a display-cache image. Returns the original buffer unchanged if the
 * input is small, is not a raster photo, or if compression fails or would not
 * actually save anything — callers can always upload what they get back.
 */
export async function compressDisplayImage(
  buffer: Buffer,
  contentType: string,
): Promise<CompressedImage> {
  const unchanged: CompressedImage = {
    buffer,
    contentType,
    wasCompressed: false,
  };

  // SVG is vector; GIF may be animated and sharp would flatten it to one frame.
  if (contentType === "image/svg+xml" || contentType === "image/gif") {
    return unchanged;
  }

  if (buffer.byteLength < MIN_BYTES_TO_COMPRESS) {
    return unchanged;
  }

  try {
    const pipeline = sharp(buffer).rotate().resize({
      width: MAX_EDGE_PX,
      height: MAX_EDGE_PX,
      fit: "inside",
      withoutEnlargement: true,
    });

    const isPng = contentType === "image/png";
    const output = isPng
      ? await pipeline.png({ quality: QUALITY, compressionLevel: 9 }).toBuffer()
      : await pipeline.jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();

    // A re-encode can come out larger than a well-optimised original.
    if (output.byteLength >= buffer.byteLength) {
      return unchanged;
    }

    return {
      buffer: output,
      contentType: isPng ? "image/png" : "image/jpeg",
      wasCompressed: true,
    };
  } catch (error) {
    // Never let compression block a sync — fall back to the original bytes.
    logWarn("[Media] Image compression failed, uploading original", {
      contentType,
      bytes: buffer.byteLength,
      error: error instanceof Error ? error.message : String(error),
    });
    return unchanged;
  }
}
