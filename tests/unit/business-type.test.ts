import { describe, expect, it } from "@jest/globals";
import { decideBusinessType } from "@/lib/business-dna/business-type";

const cat = (name: string | null, displayName: string | null) => ({
  name,
  displayName,
});

describe("decideBusinessType", () => {
  it("primary Nightclub", () => {
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:night_club", "Nightclub") },
        preferredType: "restaurant",
      }),
    ).toBe("nightclub");
  });

  it("primary Night club with Disco club and Dance club", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:night_club", "Night club"),
          additionalCategories: [
            cat("gcid:disco", "Disco club"),
            cat("gcid:dance_club", "Dance club"),
          ],
        },
        preferredType: "restaurant",
      }),
    ).toBe("nightclub");
  });

  it("primary Disco club with Night club and Dance club", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:disco", "Disco club"),
          additionalCategories: [
            cat("gcid:night_club", "Night club"),
            cat("gcid:dance_club", "Dance club"),
          ],
        },
        preferredType: "restaurant",
      }),
    ).toBe("nightclub");
  });

  it("matches on the id when Google localised the display name", () => {
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:night_club", "ملهى ليلي") },
      }),
    ).toBe("nightclub");
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:dentist", "طبيب أسنان") },
      }),
    ).toBe("dental_clinic");
  });

  it("accepts ids with the categories/ prefix", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("categories/gcid:night_club", "ملهى ليلي"),
        },
      }),
    ).toBe("nightclub");
  });

  it("falls back to the display name when the id is missing", () => {
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat(null, "Night club") },
      }),
    ).toBe("nightclub");
  });

  it("a restaurant, a cafe and a dental clinic", () => {
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:restaurant", "Restaurant") },
      }),
    ).toBe("restaurant");
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:cafe", "Cafe") },
      }),
    ).toBe("cafe");
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:dental_clinic", "Dental clinic"),
        },
        preferredType: "restaurant",
      }),
    ).toBe("dental_clinic");
  });

  it("matches short words only as whole words", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat(
            "gcid:barbecue_restaurant",
            "Barbecue restaurant",
          ),
        },
      }),
    ).toBe("restaurant");
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:discount_store", "Discount store"),
        },
      }),
    ).toBe("retail");
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:hookah_bar", "Hookah bar") },
      }),
    ).toBe("bar");
  });

  it("uses an additional category when the primary is unknown", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:event_venue", "Event venue"),
          additionalCategories: [
            cat("gcid:wedding_venue", "Wedding venue"),
            cat("gcid:lounge", "Lounge"),
          ],
        },
        preferredType: "restaurant",
      }),
    ).toBe("lounge");
  });

  it("uses the onboarding choice only when no category is known", () => {
    const unknown = {
      primaryCategory: cat("gcid:event_venue", "Event venue"),
    };
    expect(
      decideBusinessType({ categories: unknown, preferredType: "restaurant" }),
    ).toBe("restaurant");
    expect(
      decideBusinessType({ categories: unknown, preferredType: "services" }),
    ).toBe("professional_services");
    expect(
      decideBusinessType({ categories: unknown, preferredType: "other" }),
    ).toBe("general");
  });

  it("refines the medical onboarding choice with the category", () => {
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat("gcid:medical_lab", "Medical laboratory"),
        },
        preferredType: "medical",
      }),
    ).toBe("medical_general");
    expect(
      decideBusinessType({
        categories: {
          primaryCategory: cat(
            "gcid:laser_hair_removal_service",
            "Laser hair removal service",
          ),
        },
        preferredType: "medical",
      }),
    ).toBe("aesthetic_clinic");
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:event_venue", "Event venue") },
        preferredType: "medical",
      }),
    ).toBe("medical_general");
  });

  it("uses the title only when the location has no category", () => {
    expect(decideBusinessType({ title: "Sunrise Hotel" })).toBe("hotel");
    expect(
      decideBusinessType({ title: "Bright Smile", preferredType: "medical" }),
    ).toBe("medical_general");
  });

  it("returns the generic default when nothing is known", () => {
    expect(decideBusinessType({})).toBe("business");
    expect(
      decideBusinessType({
        categories: { primaryCategory: cat("gcid:event_venue", "Event venue") },
        title: "Venue 9",
      }),
    ).toBe("business");
  });
});
