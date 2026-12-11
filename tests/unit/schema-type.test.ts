import { describe, expect, it } from "@jest/globals";
import {
  schemaTypeForCategory,
  schemaTypes,
} from "@/lib/assistant/reports/schema-type";

describe("schemaTypeForCategory", () => {
  it.each([
    ["gcid:night_club", "NightClub"],
    ["categories/gcid:night_club", "NightClub"],
    ["gcid:disco", "NightClub"],
    ["gcid:dance_club", "NightClub"],
    ["gcid:bar", "BarOrPub"],
    ["gcid:pub", "BarOrPub"],
    ["gcid:cocktail_bar", "BarOrPub"],
    ["gcid:lounge", "BarOrPub"],
    ["gcid:hookah_bar", "LocalBusiness"],
    ["gcid:restaurant", "Restaurant"],
    ["gcid:lebanese_restaurant", "Restaurant"],
    ["gcid:mediterranean_restaurant", "Restaurant"],
    ["gcid:cafe", "CafeOrCoffeeShop"],
    ["gcid:coffee_shop", "CafeOrCoffeeShop"],
    ["gcid:bakery", "Bakery"],
    ["gcid:beauty_salon", "BeautySalon"],
    ["gcid:hair_salon", "HairSalon"],
    ["gcid:barber_shop", "HairSalon"],
    ["gcid:nail_salon", "NailSalon"],
    ["gcid:spa", "HealthAndBeautyBusiness"],
    ["gcid:day_spa", "DaySpa"],
    ["gcid:gym", "ExerciseGym"],
    ["gcid:fitness_center", "ExerciseGym"],
    ["gcid:hotel", "Hotel"],
    ["gcid:dentist", "Dentist"],
    ["gcid:dental_clinic", "Dentist"],
    ["gcid:event_venue", "LocalBusiness"],
    ["gcid:snack_bar", "LocalBusiness"],
    ["gcid:car_wash", "LocalBusiness"],
    [null, "LocalBusiness"],
    ["", "LocalBusiness"],
  ])("%s -> %s", (id, type) => {
    expect(schemaTypeForCategory(id)).toBe(type);
  });
});

describe("schemaTypes", () => {
  it("keeps one type when every category maps to it", () => {
    expect(
      schemaTypes("gcid:night_club", ["gcid:disco", "gcid:dance_club"]),
    ).toBe("NightClub");
  });

  it("adds an exact type from an additional category as an array", () => {
    expect(schemaTypes("gcid:night_club", ["gcid:restaurant"])).toEqual([
      "NightClub",
      "Restaurant",
    ]);
  });

  it("uses an additional category's type when the primary has none", () => {
    expect(schemaTypes("gcid:event_venue", ["gcid:night_club"])).toBe(
      "NightClub",
    );
  });

  it("falls back to LocalBusiness when nothing maps", () => {
    expect(schemaTypes("gcid:event_venue", [])).toBe("LocalBusiness");
    expect(schemaTypes(null, [])).toBe("LocalBusiness");
  });
});
