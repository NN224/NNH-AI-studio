import { describe, expect, it } from "@jest/globals";
import { listingDetails } from "@/lib/listings/details";

describe("listingDetails", () => {
  it("lists every field the location has, address on one line", () => {
    expect(
      listingDetails({
        locationName: "Club One",
        address: {
          addressLines: ["Building 1", "Sheikh Zayed Road"],
          locality: "Dubai",
          administrativeArea: null,
          postalCode: "",
        },
        phone: "+971 4 000 0000",
        websiteUrl: "https://example.com",
        primaryCategory: "Night club",
        description: "A club.",
      }),
    ).toEqual([
      { field: "name", value: "Club One" },
      { field: "address", value: "Building 1, Sheikh Zayed Road, Dubai" },
      { field: "phone", value: "+971 4 000 0000" },
      { field: "website", value: "https://example.com" },
      { field: "category", value: "Night club" },
      { field: "description", value: "A club." },
    ]);
  });

  it("skips missing and blank fields", () => {
    expect(
      listingDetails({
        locationName: "Club One",
        address: null,
        phone: "  ",
        websiteUrl: null,
        primaryCategory: null,
        description: null,
      }),
    ).toEqual([{ field: "name", value: "Club One" }]);
  });

  it("drops Google tracking parameters from the website", () => {
    const [website] = listingDetails({
      locationName: null,
      address: null,
      phone: null,
      websiteUrl:
        "https://example.com/menu?utm_source=google&utm_medium=organic&utm_campaign=gbp&table=4",
      primaryCategory: null,
      description: null,
    });
    expect(website).toEqual({
      field: "website",
      value: "https://example.com/menu?table=4",
    });
  });
});
