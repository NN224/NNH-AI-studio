import { describe, expect, test } from "@jest/globals";
import {
  suggestCategories,
  type SuggestionInput,
} from "@/lib/profile/category-suggestions";

const cat = (
  id: string,
  displayName: string,
): { name: string; displayName: string } => ({
  name: `categories/gcid:${id}`,
  displayName,
});
const catalogue = [
  cat("night_club", "Night club"),
  cat("bar", "Bar"),
  cat("lounge", "Lounge"),
  cat("dance_club", "Dance club"),
  cat("event_venue", "Event venue"),
  cat("live_music_venue", "Live music venue"),
  cat("karaoke_bar", "Karaoke bar"),
  cat("hookah_bar", "Hookah bar"),
  cat("club", "Club"),
  cat("hotel", "Hotel"),
];
const base: SuggestionInput = {
  primaryCategoryId: "categories/gcid:night_club",
  currentCategoryIds: [],
  catalogue,
  keywords: [],
  hiddenKeywords: [],
  tagOverrides: {},
  attributes: null,
};
const names = (i: Partial<SuggestionInput>): string[] =>
  suggestCategories({ ...base, ...i }).map((s) => s.name.split(":")[1]);

describe("suggestCategories", () => {
  test("related categories for the primary, max 5, never the primary", () => {
    const out = names({});
    expect(out).toEqual([
      "bar",
      "lounge",
      "dance_club",
      "event_venue",
      "live_music_venue",
    ]);
  });

  test("search terms come first and win over the related reason; most specific match only", () => {
    const out = suggestCategories({
      ...base,
      keywords: [{ keyword: "best dance club dubai" }],
    });
    expect(out[0]).toMatchObject({
      name: "categories/gcid:dance_club",
      reason: { kind: "search", detail: "best dance club dubai" },
    });
    expect(out.filter((s) => s.name.endsWith(":bar"))[0]?.reason.kind).toBe(
      "related",
    );
  });

  test("hidden, irrelevant and competitor terms are skipped", () => {
    const search = suggestCategories({
      ...base,
      keywords: [
        { keyword: "Bar" },
        { keyword: "event venue", relevance: "irrelevant" },
        { keyword: "lounge" },
        { keyword: "dance club" },
      ],
      hiddenKeywords: ["bar"],
      tagOverrides: { lounge: "competitor" },
    })
      .filter((s) => s.reason.kind === "search")
      .map((s) => s.name.split(":")[1]);
    expect(search).toEqual(["dance_club"]);
  });

  test("attributes that are on suggest their category", () => {
    const out = suggestCategories({
      ...base,
      primaryCategoryId: null,
      attributes: [
        { name: "attributes/has_karaoke_nights", values: [true] },
        { name: "attributes/has_live_music", values: [false] },
      ],
    });
    expect(out).toEqual([
      {
        ...cat("karaoke_bar", "Karaoke bar"),
        reason: { kind: "attribute", detail: "karaoke" },
      },
    ]);
  });

  test("current categories are excluded and the total never passes 9", () => {
    expect(names({ currentCategoryIds: ["gcid:bar"] })).not.toContain("bar");
    const nine = Array.from({ length: 9 }, (_, i) => `gcid:x${i}`);
    expect(names({ currentCategoryIds: nine })).toEqual([]);
    expect(names({ currentCategoryIds: nine.slice(0, 7) })).toHaveLength(2);
  });

  test("a category found by several sources appears once", () => {
    const out = names({ keywords: [{ keyword: "bar" }, { keyword: "bar" }] });
    expect(out.filter((n) => n === "bar")).toHaveLength(1);
  });

  test("search terms: long queries and vaguer matches of a taken category suggest nothing", () => {
    const search = suggestCategories({
      ...base,
      keywords: [
        {
          keyword: "can i take a girl from the club to my hotel room in dubai",
        },
        { keyword: "night club" },
      ],
    }).filter((s) => s.reason.kind === "search");
    expect(search).toEqual([]);
  });

  test("search terms only suggest categories related to the primary", () => {
    const search = suggestCategories({
      ...base,
      keywords: [
        { keyword: "hotel dubai" },
        { keyword: "jbr hookah bar" },
        { keyword: "arabic lounge dubai" },
      ],
    })
      .filter((s) => s.reason.kind === "search")
      .map((s) => s.name.split(":")[1]);
    expect(search).toEqual(["lounge"]);
  });
});
