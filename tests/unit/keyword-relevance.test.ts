import { describe, expect, it } from "@jest/globals";
import {
  addressPlaces,
  resolveEffectiveRelevance,
  type RelevanceTag,
} from "@/lib/insights/keyword-relevance";

const none = new Map<string, RelevanceTag>();

function tagOf(
  keyword: string,
  name: string,
  categories: string[],
  places: string[] = ["Dubai"],
  overrides: Map<string, RelevanceTag> = none,
): RelevanceTag | undefined {
  return resolveEffectiveRelevance(
    keyword,
    keyword,
    "relevant",
    overrides,
    name,
    categories,
    places,
  );
}

describe("resolveEffectiveRelevance: brand", () => {
  const velora = ["Night club", "Cocktail bar"];

  it("tags terms that carry the venue's own name as brand", () => {
    expect(tagOf("velora dubai", "Velora Night Club", velora)).toBe("brand");
    expect(tagOf("velora guest list", "Velora Night Club", velora)).toBe(
      "brand",
    );
  });

  it("leaves terms made of category or area words alone", () => {
    expect(tagOf("night club business bay", "Velora Night Club", velora)).toBe(
      "relevant",
    );
  });

  it("finds no brand words when the name is only category and area words", () => {
    expect(tagOf("dubai night club", "Dubai Night Club", ["Night club"])).toBe(
      "relevant",
    );
  });

  it("folds accents", () => {
    expect(
      tagOf("lumiere beauty lounge", "Lumière Beauty Lounge", ["Beauty salon"]),
    ).toBe("brand");
  });

  it("needs every distinctive word of the name", () => {
    const cats = ["Restaurant", "Mediterranean restaurant"];
    expect(tagOf("olive ember", "Olive & Ember Restaurant", cats)).toBe(
      "brand",
    );
    expect(tagOf("olive oil", "Olive & Ember Restaurant", cats)).toBe(
      "relevant",
    );
  });

  it("lets the owner's choice win over brand", () => {
    const overrides = new Map<string, RelevanceTag>([
      ["velora dubai", "location"],
    ]);
    expect(
      tagOf("velora dubai", "Velora Night Club", velora, ["Dubai"], overrides),
    ).toBe("location");
  });
});

describe("addressPlaces", () => {
  it("returns the locality and area that are set", () => {
    expect(
      addressPlaces({ locality: "Dubai", administrativeArea: "" }),
    ).toEqual(["Dubai"]);
    expect(addressPlaces(null)).toEqual([]);
  });
});
