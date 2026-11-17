import { describe, expect, it } from "@jest/globals";
import {
  buildLocalBusinessSchema,
  jsonLdScriptTag,
  schemaTypeForCategory,
  type LocalBusinessSource,
} from "@/lib/assistant/reports/local-business-schema";

const EMPTY: LocalBusinessSource = {
  locationName: null,
  description: null,
  websiteUrl: null,
  phone: null,
  primaryCategoryId: null,
  address: null,
  latitude: null,
  longitude: null,
  regularHours: null,
  coverUrl: null,
  logoUrl: null,
  socialProfiles: null,
  metadata: null,
};

const FULL: LocalBusinessSource = {
  locationName: "Club One",
  description: "A night club in Dubai.",
  websiteUrl: "https://clubone.example/?utm_source=gbp&utm_medium=organic",
  phone: "+971 4 000 0000",
  primaryCategoryId: "gcid:night_club",
  address: {
    addressLines: ["Building 1", "Sheikh Zayed Road"],
    locality: "Dubai",
    administrativeArea: "Dubai",
    postalCode: "",
    regionCode: "AE",
  },
  latitude: "25.2048",
  longitude: "55.2708",
  regularHours: {
    periods: [
      {
        openDay: "SATURDAY",
        openTime: { hours: 22 },
        closeDay: "SUNDAY",
        closeTime: { hours: 4 },
      },
    ],
  },
  coverUrl: "https://img.example/cover.jpg",
  logoUrl: "https://img.example/logo.png",
  socialProfiles: { instagram: "https://instagram.com/clubone", tiktok: "" },
  metadata: { mapsUri: "https://maps.google.com/?cid=1" },
};

describe("schemaTypeForCategory", () => {
  it.each([
    ["gcid:night_club", "NightClub"],
    ["categories/gcid:night_club", "NightClub"],
    ["gcid:bar", "BarOrPub"],
    ["gcid:pub", "BarOrPub"],
    ["gcid:cocktail_bar", "BarOrPub"],
    ["gcid:lounge", "BarOrPub"],
    ["gcid:restaurant", "Restaurant"],
    ["gcid:lebanese_restaurant", "Restaurant"],
    ["gcid:cafe", "CafeOrCoffeeShop"],
    ["gcid:coffee_shop", "CafeOrCoffeeShop"],
    ["gcid:bakery", "Bakery"],
    ["gcid:beauty_salon", "BeautySalon"],
    ["gcid:hair_salon", "HairSalon"],
    ["gcid:barber_shop", "HairSalon"],
    ["gcid:nail_salon", "NailSalon"],
    ["gcid:spa", "DaySpa"],
    ["gcid:day_spa", "DaySpa"],
    ["gcid:gym", "ExerciseGym"],
    ["gcid:fitness_center", "ExerciseGym"],
    ["gcid:hotel", "Hotel"],
    ["gcid:dentist", "Dentist"],
    ["gcid:snack_bar", "LocalBusiness"],
    ["gcid:car_wash", "LocalBusiness"],
    [null, "LocalBusiness"],
    ["", "LocalBusiness"],
  ])("%s -> %s", (id, type) => {
    expect(schemaTypeForCategory(id)).toBe(type);
  });
});

describe("buildLocalBusinessSchema", () => {
  it("builds the full JSON-LD and reports nothing missing", () => {
    const { jsonLd, missing } = buildLocalBusinessSchema(FULL);
    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "NightClub",
      name: "Club One",
      description: "A night club in Dubai.",
      url: "https://clubone.example",
      telephone: "+971 4 000 0000",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Building 1, Sheikh Zayed Road",
        addressLocality: "Dubai",
        addressRegion: "Dubai",
        addressCountry: "AE",
      },
      geo: { "@type": "GeoCoordinates", latitude: 25.2048, longitude: 55.2708 },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: "Saturday",
          opens: "22:00",
          closes: "04:00",
        },
      ],
      image: ["https://img.example/cover.jpg", "https://img.example/logo.png"],
      sameAs: ["https://instagram.com/clubone"],
      hasMap: "https://maps.google.com/?cid=1",
    });
    expect(missing).toEqual([]);
  });

  it("keeps hours past midnight as one specification on the opening day", () => {
    const { jsonLd } = buildLocalBusinessSchema(FULL);
    expect(jsonLd.openingHoursSpecification).toHaveLength(1);
  });

  it("writes a 24-hour day as 00:00-23:59", () => {
    const { jsonLd } = buildLocalBusinessSchema({
      ...EMPTY,
      regularHours: {
        periods: [
          {
            openDay: "MONDAY",
            openTime: {},
            closeDay: "MONDAY",
            closeTime: { hours: 24 },
          },
          {
            openDay: "TUESDAY",
            openTime: {},
            closeDay: "WEDNESDAY",
            closeTime: {},
          },
        ],
      },
    });
    expect(jsonLd.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "00:00",
        closes: "23:59",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Tuesday",
        opens: "00:00",
        closes: "23:59",
      },
    ]);
  });

  it("lists only open days: closed days and broken periods are left out", () => {
    const { jsonLd } = buildLocalBusinessSchema({
      ...EMPTY,
      regularHours: {
        periods: [
          {
            openDay: "FRIDAY",
            openTime: { hours: 21, minutes: 30 },
            closeDay: "SATURDAY",
            closeTime: { hours: 3 },
          },
          { openDay: "SOMEDAY", closeDay: "SOMEDAY" },
          "nonsense",
        ],
      },
    });
    expect(jsonLd.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Friday",
        opens: "21:30",
        closes: "03:00",
      },
    ]);
  });

  it("strips utm tags but keeps other query parameters", () => {
    const { jsonLd } = buildLocalBusinessSchema({
      ...EMPTY,
      websiteUrl: "https://example.com/menu?lang=en&utm_campaign=x",
    });
    expect(jsonLd.url).toBe("https://example.com/menu?lang=en");
  });

  it("never emits aggregateRating or review", () => {
    const { jsonLd } = buildLocalBusinessSchema(FULL);
    expect(jsonLd).not.toHaveProperty("aggregateRating");
    expect(jsonLd).not.toHaveProperty("review");
  });

  it("lists every missing recommended field in a stable order", () => {
    const { jsonLd, missing } = buildLocalBusinessSchema({
      ...EMPTY,
      locationName: "Club One",
    });
    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Club One",
    });
    expect(missing).toEqual([
      "address",
      "phone",
      "website",
      "hours",
      "geo",
      "description",
      "image",
    ]);
  });

  it("does not throw on odd input", () => {
    const odd = {
      ...EMPTY,
      address: "Dubai",
      latitude: "not a number",
      longitude: "55",
      regularHours: { periods: "all day" },
      socialProfiles: ["x"],
      metadata: 42,
      websiteUrl: "not a url",
    } as unknown as LocalBusinessSource;
    expect(() => buildLocalBusinessSchema(odd)).not.toThrow();
    const { jsonLd, missing } = buildLocalBusinessSchema(odd);
    expect(jsonLd).not.toHaveProperty("geo");
    expect(jsonLd).not.toHaveProperty("address");
    expect(missing).toContain("geo");
    expect(missing).toContain("hours");
  });
});

describe("jsonLdScriptTag", () => {
  it("restores the reading order that jsonb storage loses", () => {
    const tag = jsonLdScriptTag({
      geo: {},
      name: "A",
      "@type": "NightClub",
      "@context": "https://schema.org",
    });
    expect(tag.indexOf("@context")).toBeLessThan(tag.indexOf("@type"));
    expect(tag.indexOf("@type")).toBeLessThan(tag.indexOf('"name"'));
    expect(tag.indexOf('"name"')).toBeLessThan(tag.indexOf('"geo"'));
  });

  it("wraps pretty JSON in a JSON-LD script tag that a value cannot close", () => {
    const tag = jsonLdScriptTag({ name: "A</script><b>" });
    expect(tag).toBe(
      '<script type="application/ld+json">\n{\n  "name": "A\\u003c/script>\\u003cb>"\n}\n</script>',
    );
    const json = tag.split("\n").slice(1, -1).join("\n");
    expect(JSON.parse(json)).toEqual({ name: "A</script><b>" });
  });
});
