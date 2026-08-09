import sharp from "sharp";
import { compressDisplayImage } from "@/lib/media/compress-image";

/**
 * Builds a noisy photo-like JPEG. Flat colour compresses to almost nothing and
 * would make the size assertions meaningless.
 */
async function makePhotoJpeg(width: number, height: number): Promise<Buffer> {
  const channels = 3;
  const pixels = Buffer.alloc(width * height * channels);
  for (let i = 0; i < pixels.length; i += 1) {
    pixels[i] = (i * 7 + ((i / width) | 0) * 13) % 256;
  }
  return sharp(pixels, { raw: { width, height, channels } })
    .jpeg({ quality: 100 })
    .toBuffer();
}

describe("compressDisplayImage", () => {
  test("shrinks an oversized photo and reports it compressed", async () => {
    // Arrange
    const original = await makePhotoJpeg(3000, 2000);

    // Act
    const result = await compressDisplayImage(original, "image/jpeg");

    // Assert
    expect(result.wasCompressed).toBe(true);
    expect(result.buffer.byteLength).toBeLessThan(original.byteLength);
    expect(result.contentType).toBe("image/jpeg");
  });

  test("caps the longest edge at 1600px", async () => {
    // Arrange
    const original = await makePhotoJpeg(3000, 2000);

    // Act
    const result = await compressDisplayImage(original, "image/jpeg");
    const meta = await sharp(result.buffer).metadata();

    // Assert
    expect(meta.width).toBe(1600);
    expect(meta.height).toBe(1067);
  });

  test("does not enlarge an image smaller than the cap", async () => {
    // Arrange
    const original = await makePhotoJpeg(800, 600);

    // Act
    const result = await compressDisplayImage(original, "image/jpeg");
    const meta = await sharp(result.buffer).metadata();

    // Assert
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(600);
  });

  test("returns SVG untouched because it is vector, not raster", async () => {
    // Arrange
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">${"<!-- pad -->".repeat(
        20000,
      )}</svg>`,
    );

    // Act
    const result = await compressDisplayImage(svg, "image/svg+xml");

    // Assert
    expect(result.wasCompressed).toBe(false);
    expect(result.buffer).toBe(svg);
  });

  test("returns GIF untouched so animation frames survive", async () => {
    // Arrange
    const gif = Buffer.alloc(200 * 1024, 1);

    // Act
    const result = await compressDisplayImage(gif, "image/gif");

    // Assert
    expect(result.wasCompressed).toBe(false);
    expect(result.buffer).toBe(gif);
  });

  test("leaves small images alone", async () => {
    // Arrange
    const tiny = await makePhotoJpeg(40, 40);

    // Act
    const result = await compressDisplayImage(tiny, "image/jpeg");

    // Assert
    expect(result.wasCompressed).toBe(false);
    expect(result.buffer).toBe(tiny);
  });

  test("falls back to the original when the bytes are not a valid image", async () => {
    // Arrange
    const garbage = Buffer.alloc(200 * 1024, 9);

    // Act
    const result = await compressDisplayImage(garbage, "image/jpeg");

    // Assert
    expect(result.wasCompressed).toBe(false);
    expect(result.buffer).toBe(garbage);
  });
});
