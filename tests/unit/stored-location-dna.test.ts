import { describe, expect, it } from "@jest/globals";
import { createSmartDefaultDNA } from "@/lib/business-dna/extractors";
import { storedLocationToGoogle } from "@/lib/business-dna/stored-location";

const row = (over: Record<string, unknown>) => ({
  locationName: "XO Club",
  primaryCategory: null,
  primaryCategoryId: null,
  additionalCategories: null,
  phone: null,
  websiteUrl: null,
  address: null,
  regularHours: null,
  ...over,
});

describe("storedLocationToGoogle", () => {
  it("reads additional categories from the stored jsonb and drops junk", () => {
    const google = storedLocationToGoogle(
      row({
        primaryCategoryId: "gcid:night_club",
        primaryCategory: "Night club",
        additionalCategories: [
          { categoryId: "gcid:disco", displayName: "Disco club" },
          null,
          "x",
          { categoryId: "", displayName: "" },
        ],
      }),
      "locations/1",
    );
    expect(google.categories?.additionalCategories).toEqual([
      { name: "gcid:disco", displayName: "Disco club" },
    ]);
    expect(google.categories?.primaryCategory?.name).toBe("gcid:night_club");
  });

  it("has no categories when none are stored", () => {
    expect(storedLocationToGoogle(row({}), "locations/1").categories).toBe(
      null,
    );
  });
});

describe("createSmartDefaultDNA for the production nightclubs", () => {
  const cases = [
    row({ primaryCategoryId: "gcid:night_club", primaryCategory: "Nightclub" }),
    row({
      primaryCategoryId: "categories/gcid:night_club",
      primaryCategory: "Night club",
      additionalCategories: [
        { categoryId: "gcid:disco", displayName: "Disco club" },
        { categoryId: "gcid:dance_club", displayName: "Dance club" },
      ],
    }),
    row({
      primaryCategoryId: "gcid:disco",
      primaryCategory: "Disco club",
      additionalCategories: [
        { categoryId: "gcid:night_club", displayName: "Night club" },
        { categoryId: "gcid:dance_club", displayName: "Dance club" },
      ],
    }),
  ];

  it.each(cases)("ignores the onboarding 'restaurant' choice", (stored) => {
    const dna = createSmartDefaultDNA(
      storedLocationToGoogle(stored, "locations/1"),
      "restaurant",
    );
    expect(dna).toMatchObject({
      businessType: "nightclub",
      voiceTone: "witty",
      languageStyle: "modern",
      signature: "See you soon!\nXO Club Team",
    });
    expect(dna.keyServices).toContain("VIP Tables & Bottle Service");
  });
});
