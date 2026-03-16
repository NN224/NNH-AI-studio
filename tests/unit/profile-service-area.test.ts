import { describe, expect, it } from "@jest/globals";
import {
  getServiceAreaPlaces,
  normalizeServiceArea,
  toGoogleServiceArea,
} from "@/lib/profile/service-area";

describe("profile service area helpers", () => {
  it("normalizes Google placeInfos into the profile editor shape", () => {
    const normalized = normalizeServiceArea({
      businessType: "CUSTOMER_LOCATION_ONLY",
      places: {
        placeInfos: [
          {
            placeId: "dubai-id",
            placeName: "Dubai",
          },
        ],
      },
      regionCode: "AE",
    });

    expect(normalized).toEqual({
      businessType: "CUSTOMER_LOCATION_ONLY",
      places: {
        places: [
          {
            placeId: "dubai-id",
            placeName: "Dubai",
          },
        ],
      },
      regionCode: "AE",
    });
  });

  it("reads places from either profile or Google service area payloads", () => {
    expect(
      getServiceAreaPlaces({
        places: {
          places: [{ placeId: "1", placeName: "Dubai" }],
        },
      }),
    ).toEqual([{ placeId: "1", placeName: "Dubai" }]);

    expect(
      getServiceAreaPlaces({
        places: {
          placeInfos: [{ placeId: "2", placeName: "Sharjah" }],
        },
      }),
    ).toEqual([{ placeId: "2", placeName: "Sharjah" }]);
  });

  it("converts the profile editor shape back into Google placeInfos", () => {
    expect(
      toGoogleServiceArea({
        businessType: "CUSTOMER_LOCATION_ONLY",
        places: {
          places: [{ placeId: "1", placeName: "Dubai" }],
        },
        regionCode: "AE",
      }),
    ).toEqual({
      businessType: "CUSTOMER_LOCATION_ONLY",
      places: {
        placeInfos: [{ placeId: "1", placeName: "Dubai" }],
      },
      regionCode: "AE",
    });
  });
});
