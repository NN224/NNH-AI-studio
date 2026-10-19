import { describe, expect, it } from "@jest/globals";
import {
  SOCIAL_ATTRIBUTE_IDS,
  ATTRIBUTE_TO_PLATFORM,
  buildSocialAttributesPatch,
} from "@/lib/google/social-attributes";

describe("SOCIAL_ATTRIBUTE_IDS and ATTRIBUTE_TO_PLATFORM", () => {
  it("contains all 8 supported social platforms", () => {
    const supportedPlatforms = [
      "facebook",
      "instagram",
      "linkedin",
      "twitter",
      "youtube",
      "tiktok",
      "pinterest",
      "whatsapp",
    ];

    expect(Object.keys(SOCIAL_ATTRIBUTE_IDS).sort()).toEqual(
      supportedPlatforms.sort(),
    );
  });

  it("correctly inverts SOCIAL_ATTRIBUTE_IDS in ATTRIBUTE_TO_PLATFORM", () => {
    for (const [platform, attrId] of Object.entries(SOCIAL_ATTRIBUTE_IDS)) {
      expect(ATTRIBUTE_TO_PLATFORM[attrId]).toBe(platform);
    }
  });
});

describe("buildSocialAttributesPatch", () => {
  const googleLocationId = "locations/123456789";

  it("masks only the platforms present in the input", () => {
    const resultEmpty = buildSocialAttributesPatch(googleLocationId, {});
    expect(resultEmpty.attributeMask).toBe("");
    expect(resultEmpty.body.name).toBe(`${googleLocationId}/attributes`);
    expect(resultEmpty.body.attributes).toEqual([]);

    const partial = buildSocialAttributesPatch(googleLocationId, {
      facebook: "https://facebook.com/x",
      instagram: "",
    });
    expect(partial.attributeMask).toBe(
      "attributes/url_facebook,attributes/url_instagram",
    );
    expect(partial.body.attributes).toEqual([
      {
        name: "attributes/url_facebook",
        uriValues: [{ uri: "https://facebook.com/x" }],
      },
    ]);
  });

  it("excludes empty, whitespace-only, null, or undefined URLs from the body", () => {
    const result = buildSocialAttributesPatch(googleLocationId, {
      facebook: "",
      instagram: "   ",
      linkedin: null,
      twitter: undefined,
      youtube: "https://youtube.com/@mybusiness",
    });

    expect(result.body.attributes).toHaveLength(1);
    expect(result.body.attributes[0]).toEqual({
      name: "attributes/url_youtube",
      uriValues: [{ uri: "https://youtube.com/@mybusiness" }],
    });
  });

  it("excludes invalid URLs from the body", () => {
    const result = buildSocialAttributesPatch(googleLocationId, {
      facebook: "not-a-valid-url",
      instagram: "ftp://example.com/instagram",
      linkedin: "javascript:alert(1)",
      twitter: "https://x.com/mybusiness",
    });

    expect(result.body.attributes).toHaveLength(1);
    expect(result.body.attributes[0]).toEqual({
      name: "attributes/url_twitter",
      uriValues: [{ uri: "https://x.com/mybusiness" }],
    });
  });

  it("ignores unknown platform keys", () => {
    const result = buildSocialAttributesPatch(googleLocationId, {
      myspace: "https://myspace.com/mybiz",
      snapchat: "https://snapchat.com/add/mybiz",
      threads: "https://threads.net/@mybiz",
      customKey: "https://example.com/custom",
      facebook: "https://facebook.com/mybusiness",
    });

    expect(result.body.attributes).toHaveLength(1);
    expect(result.body.attributes[0]).toEqual({
      name: "attributes/url_facebook",
      uriValues: [{ uri: "https://facebook.com/mybusiness" }],
    });
  });

  it("trims valid URLs and accepts https://wa.me/... link for whatsapp", () => {
    const result = buildSocialAttributesPatch(googleLocationId, {
      facebook: "  https://facebook.com/mybusiness  ",
      whatsapp: "https://wa.me/971501234567",
    });

    expect(result.body.attributes).toHaveLength(2);
    expect(result.body.attributes).toContainEqual({
      name: "attributes/url_facebook",
      uriValues: [{ uri: "https://facebook.com/mybusiness" }],
    });
    expect(result.body.attributes).toContainEqual({
      name: "attributes/url_whatsapp",
      uriValues: [{ uri: "https://wa.me/971501234567" }],
    });
  });

  it("handles null or undefined socialProfiles gracefully", () => {
    const fromNull = buildSocialAttributesPatch(googleLocationId, null);
    const fromUndefined = buildSocialAttributesPatch(
      googleLocationId,
      undefined,
    );

    expect(fromNull.body.attributes).toEqual([]);
    expect(fromNull.attributeMask).toBe("");
    expect(fromUndefined.body.attributes).toEqual([]);
    expect(fromUndefined.attributeMask).toBe("");
  });
});
