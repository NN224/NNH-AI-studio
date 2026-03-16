import { describe, expect, it } from "@jest/globals";
import { getMediaUploadMimeConfig } from "@/lib/media/upload-mime";

describe("getMediaUploadMimeConfig", () => {
  it("keeps PNG uploads as PNG", () => {
    expect(getMediaUploadMimeConfig("image/png")).toEqual({
      contentType: "image/png",
      extension: "png",
    });
  });

  it("keeps JPEG uploads as JPEG", () => {
    expect(getMediaUploadMimeConfig("image/jpeg")).toEqual({
      contentType: "image/jpeg",
      extension: "jpg",
    });
  });

  it("rejects unsupported image formats", () => {
    expect(() => getMediaUploadMimeConfig("image/webp")).toThrow(
      "Unsupported image format. Please upload a JPG or PNG.",
    );
  });
});
