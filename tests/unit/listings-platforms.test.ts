import { describe, expect, it } from "@jest/globals";
import {
  LISTING_PLATFORMS,
  listingProgress,
  normalizeListingUrl,
  platformsFor,
} from "@/lib/listings/platforms";

const ids = (businessType: string | null): string[] =>
  platformsFor(businessType).map((p) => p.id);

describe("platformsFor", () => {
  it("shows Fresha for a salon", () => {
    expect(ids("beauty_salon")).toContain("fresha");
    expect(ids("beauty_salon")).toHaveLength(8);
  });

  it("hides Fresha for other types", () => {
    expect(ids("nightclub")).not.toContain("fresha");
    expect(ids("nightclub")).toHaveLength(7);
  });

  it("hides Fresha when the type is unknown", () => {
    expect(ids("business")).not.toContain("fresha");
    expect(ids(null)).not.toContain("fresha");
  });

  it("keeps the catalogue order", () => {
    expect(ids("nightclub")).toEqual([
      "apple",
      "bing",
      "facebook",
      "instagram",
      "tripadvisor",
      "foursquare",
      "twogis",
    ]);
  });

  it("marks Facebook and Instagram as setup guides", () => {
    const guides = LISTING_PLATFORMS.filter((p) => p.isGuide).map((p) => p.id);
    expect(guides).toEqual(["facebook", "instagram"]);
  });
});

describe("listingProgress", () => {
  const platforms = platformsFor("nightclub");

  it("counts nothing done", () => {
    expect(listingProgress(platforms, [])).toEqual({ done: 0, total: 7 });
  });

  it("counts only ids that are in the list", () => {
    expect(
      listingProgress(platforms, ["apple", "bing", "fresha", "apple"]),
    ).toEqual({ done: 2, total: 7 });
  });
});

describe("normalizeListingUrl", () => {
  it("treats empty input as no link", () => {
    expect(normalizeListingUrl("")).toEqual({ ok: true, url: null });
    expect(normalizeListingUrl("   ")).toEqual({ ok: true, url: null });
    expect(normalizeListingUrl(undefined)).toEqual({ ok: true, url: null });
  });

  it("keeps a valid link, trimmed", () => {
    expect(normalizeListingUrl("  https://maps.apple.com/place?id=1 ")).toEqual(
      { ok: true, url: "https://maps.apple.com/place?id=1" },
    );
    expect(normalizeListingUrl("http://example.com/x")).toEqual({
      ok: true,
      url: "http://example.com/x",
    });
  });

  it("rejects text that is not a link", () => {
    expect(normalizeListingUrl("abc")).toEqual({
      ok: false,
      error: "invalid_url",
    });
  });

  it("rejects other schemes", () => {
    expect(normalizeListingUrl("javascript:alert(1)")).toEqual({
      ok: false,
      error: "invalid_url",
    });
    expect(normalizeListingUrl("ftp://example.com")).toEqual({
      ok: false,
      error: "invalid_url",
    });
  });
});
