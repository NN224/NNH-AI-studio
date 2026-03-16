export function getMediaUploadMimeConfig(mimeType: string): {
  contentType: "image/jpeg" | "image/png";
  extension: "jpg" | "png";
} {
  if (mimeType === "image/png") {
    return {
      contentType: "image/png",
      extension: "png",
    };
  }

  if (mimeType === "image/jpeg") {
    return {
      contentType: "image/jpeg",
      extension: "jpg",
    };
  }

  throw new Error("Unsupported image format. Please upload a JPG or PNG.");
}
