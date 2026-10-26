import { describe, expect, test } from "@jest/globals";
import {
  computeCompleteness,
  countSetAttributes,
  type CompletenessInput,
} from "@/lib/profile/completeness";

const long = "x".repeat(300);

const venue: CompletenessInput = {
  locationName: "Lounge",
  primaryCategory: "Night club",
  primaryCategoryId: "gcid:night_club",
  additionalCategories: [{}],
  phone: "+971",
  websiteUrl: "https://a.example",
  description: long,
  address: { addressLines: ["Sheikh Zayed Rd"], locality: "Dubai" },
  serviceArea: null,
  regularHours: { periods: [{}] },
  socialProfiles: { instagram: "https://i", whatsapp: "https://w" },
  attributes: [
    { name: "locations/1/attributes/has_wifi", values: [true] },
    {
      name: "locations/1/attributes/url_menu",
      uriValues: [{ uri: "https://m" }],
    },
  ],
  hasLogo: true,
  hasCover: true,
  photoCount: 8,
};

const ids = (i: CompletenessInput): string[] =>
  computeCompleteness(i).gaps.map((g) => g.id);

describe("computeCompleteness", () => {
  test("a full venue is 100% with no gaps", () => {
    const r = computeCompleteness(venue);
    expect(r.percentage).toBe(100);
    expect(r.gaps).toEqual([]);
  });

  test("a storefront venue is never asked for a service area", () => {
    expect(ids({ ...venue, serviceArea: null })).not.toContain("service_area");
  });

  test("a service-only business needs places, not an address", () => {
    const base = { ...venue, address: null };
    expect(
      ids({ ...base, serviceArea: { businessType: "CUSTOMER_LOCATION_ONLY" } }),
    ).toEqual(["service_area"]);
    expect(
      ids({
        ...base,
        serviceArea: {
          businessType: "CUSTOMER_LOCATION_ONLY",
          places: { placeInfos: [{}] },
        },
      }),
    ).toEqual([]);
  });

  test("optional social networks do not count", () => {
    const r = computeCompleteness({
      ...venue,
      socialProfiles: {
        instagram: "a",
        whatsapp: "b",
        linkedin: "c",
        youtube: "d",
      },
    });
    expect(r.percentage).toBe(100);
    expect(
      ids({ ...venue, socialProfiles: { linkedin: "c", youtube: "d" } }),
    ).toContain("social");
  });

  test("description: empty is important, short is suggested, 250+ is fine", () => {
    expect(
      computeCompleteness({ ...venue, description: "" }).gaps[0],
    ).toMatchObject({ id: "description", severity: "important" });
    const short = computeCompleteness({
      ...venue,
      description: "x".repeat(100),
    });
    expect(short.gaps).toEqual([
      expect.objectContaining({
        id: "description_short",
        severity: "suggested",
      }),
    ]);
    expect(short.importantCount).toBe(0);
  });

  test("menu link is only asked of food and drink categories", () => {
    const noMenu = {
      ...venue,
      attributes: [{ name: "a/has_wifi", values: [true] }],
    };
    expect(ids(noMenu)).toContain("menu_link");
    expect(
      ids({ ...noMenu, primaryCategory: "Gym", primaryCategoryId: "gcid:gym" }),
    ).not.toContain("menu_link");
  });

  test("a bare profile lists important gaps first", () => {
    const r = computeCompleteness({
      ...venue,
      primaryCategory: null,
      phone: null,
      websiteUrl: null,
      description: null,
      regularHours: null,
      address: null,
      photoCount: 0,
      hasLogo: false,
      hasCover: false,
      attributes: null,
      socialProfiles: null,
      additionalCategories: null,
    });
    expect(r.percentage).toBeLessThan(25);
    const sev = r.gaps.map((g) => g.severity);
    expect(sev.indexOf("suggested")).toBeGreaterThan(
      sev.lastIndexOf("important"),
    );
  });

  test("photos: none is important, a few is suggested", () => {
    expect(ids({ ...venue, photoCount: 0 })).toEqual(["photos"]);
    expect(ids({ ...venue, photoCount: 2 })).toEqual(["photos_few"]);
  });

  test("countSetAttributes ignores social links and empty values", () => {
    expect(
      countSetAttributes([
        { name: "x/url_instagram", uriValues: [{ uri: "https://i" }] },
        { name: "x/has_wifi", values: [true] },
        { name: "x/empty", values: [] },
      ]),
    ).toBe(1);
  });
});
