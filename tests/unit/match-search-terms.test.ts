import {
  matchSearchTerms,
  normalizeText,
} from "@/lib/overview/match-search-terms";

const empty = { description: null, categories: [], postTexts: [] };
const term = (keyword: string) => ({ keyword, impressions: 100 });

describe("matchSearchTerms", () => {
  it("matches English case-insensitively in description, category and posts", () => {
    const [r] = matchSearchTerms([term("Coffee Shop")], {
      description: "Best coffee shop, downtown.",
      categories: ["Coffee shop"],
      postTexts: ["New menu at our COFFEE SHOP"],
    });
    expect(r.foundIn).toEqual(["description", "category", "post"]);
  });

  it("matches Arabic ignoring diacritics and alef forms", () => {
    const [r] = matchSearchTerms([term("مطعم إيطالي")], {
      ...empty,
      description: "أفضل مَطعم ايطالي في دبي",
    });
    expect(r.foundIn).toEqual(["description"]);
  });

  it("returns an empty list when the term is missing", () => {
    const [r] = matchSearchTerms([term("pizza")], {
      ...empty,
      description: "Sushi bar",
    });
    expect(r.foundIn).toEqual([]);
  });

  it("treats English singular and plural as the same term", () => {
    const [r] = matchSearchTerms([term("night clubs")], {
      ...empty,
      categories: ["Night club"],
    });
    expect(r.foundIn).toEqual(["category"]);
  });

  it("never matches an empty term", () => {
    expect(
      matchSearchTerms([term("!!")], { ...empty, description: "x" })[0].foundIn,
    ).toEqual([]);
    expect(normalizeText("A,  B")).toBe("a b");
  });
});
