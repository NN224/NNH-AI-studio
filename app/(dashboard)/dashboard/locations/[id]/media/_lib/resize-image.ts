export interface ResizedImageResult {
  base64Data: string;
  mimeType: "image/jpeg";
  width: number;
  height: number;
  sizeBytes: number;
  fileName: string;
}

export type ResizeErrorCode =
  | "error_invalid_type"
  | "error_too_small"
  | "error_too_large";

export class ResizeImageError extends Error {
  code: ResizeErrorCode;

  constructor(code: ResizeErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ResizeImageError";
    this.code = code;
  }
}

const MIN_DIMENSION = 250;
const MAX_LONG_SIDE = 2048;
const JPEG_QUALITY = 0.85;
const MAX_ALLOWED_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Resizes an image file in the browser using HTMLCanvasElement.
 * - Rejects images smaller than 250x250
 * - Scales to max 2048 px on the longest side
 * - Encodes as JPEG at 0.85 quality
 */
export async function resizeImageForGoogle(
  file: File,
): Promise<ResizedImageResult> {
  // Validate supported mime types
  const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!supportedTypes.includes(file.type)) {
    throw new ResizeImageError(
      "error_invalid_type",
      "Only JPEG, PNG, and WebP images are supported",
    );
  }

  // Pre-validate input file size
  if (file.size > MAX_ALLOWED_BYTES) {
    throw new ResizeImageError(
      "error_too_large",
      "Image exceeds maximum allowed size of 5MB",
    );
  }

  // Load file into an HTML Image element
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to load image file"));
      image.src = objectUrl;
    });

    const origWidth = img.naturalWidth || img.width;
    const origHeight = img.naturalHeight || img.height;

    // Reject smaller than 250x250
    if (origWidth < MIN_DIMENSION || origHeight < MIN_DIMENSION) {
      throw new ResizeImageError(
        "error_too_small",
        `Image is too small (${origWidth}×${origHeight}px). Minimum required is ${MIN_DIMENSION}×${MIN_DIMENSION}px.`,
      );
    }

    // Calculate scaled dimensions
    let targetWidth = origWidth;
    let targetHeight = origHeight;
    const longSide = Math.max(origWidth, origHeight);

    if (longSide > MAX_LONG_SIDE) {
      const scale = MAX_LONG_SIDE / longSide;
      targetWidth = Math.round(origWidth * scale);
      targetHeight = Math.round(origHeight * scale);
    }

    // Render to Canvas
    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context");
    }

    // Fill white background for transparent PNG/WebP images
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    // Convert to JPEG data URL
    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const base64Data = dataUrl.replace(/^data:image\/jpeg;base64,/, "");

    // Calculate approximate binary size
    const sizeBytes = Math.round((base64Data.length * 3) / 4);

    if (sizeBytes > MAX_ALLOWED_BYTES) {
      throw new ResizeImageError(
        "error_too_large",
        "Resized image exceeds 5 MB limit. Please choose a smaller photo.",
      );
    }

    return {
      base64Data,
      mimeType: "image/jpeg",
      width: targetWidth,
      height: targetHeight,
      sizeBytes,
      fileName: file.name.replace(/\.[^/.]+$/, "") + ".jpg",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
