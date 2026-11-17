import { describe, expect, it } from "@jest/globals";
import {
  buildCategoryCheck,
  categoryCheckNotes,
  categoryCheckPlainText,
} from "@/lib/assistant/reports/categories";
import type { AuditTranslate } from "@/lib/assistant/reports/audit-text";
import { parseReportBody } from "@/lib/assistant/reports/types";

const t = Object.assign(
  (key: string, values?: Record<string, string | number>): string =>
    values === undefined ? key : `${key} ${JSON.stringify(values)}`,
  { has: (key: string) => !key.endsWith(".unknown") },
) as AuditTranslate;

const SUGGESTIONS = [
  {
    name: "categories/gcid:live_music_venue",
    displayName: "Live music venue",
    reason: { kind: "attribute" as const, detail: "live_music" },
  },
  {
    name: "categories/gcid:bar",
    displayName: "Bar",
    reason: { kind: "related" as const, detail: "" },
  },
];

describe("buildCategoryCheck", () => {
  it("keeps the current categories as Google names them, without blanks or repeats", () => {
    const content = buildCategoryCheck({
      primary: " Night club ",
      additional: ["Cocktail bar", "", "Event venue", "Cocktail bar"],
      suggestions: SUGGESTIONS,
    });
    expect(content.primary).toBe("Night club");
    expect(content.additional).toEqual(["Cocktail bar", "Event venue"]);
    expect(content.limit).toBe(9);
    expect(content.suggestions).toEqual([
      {
        name: "Live music venue",
        reason: { kind: "attribute", detail: "live_music" },
      },
      { name: "Bar", reason: { kind: "related", detail: "" } },
    ]);
  });

  it("keeps a failed suggestion source apart from no suggestions", () => {
    expect(
      buildCategoryCheck({ primary: null, additional: [], suggestions: null })
        .suggestions,
    ).toBeNull();
    expect(
      buildCategoryCheck({ primary: "Bar", additional: [], suggestions: [] })
        .suggestions,
    ).toEqual([]);
  });

  it("produces content the stored-report schema accepts", () => {
    const content = buildCategoryCheck({
      primary: "Night club",
      additional: ["Cocktail bar"],
      suggestions: SUGGESTIONS,
    });
    expect(parseReportBody("categories", content)).toEqual({
      kind: "categories",
      content,
    });
  });
});

describe("categoryCheckNotes", () => {
  it("states how many additional categories are used out of the limit", () => {
    const content = buildCategoryCheck({
      primary: "Night club",
      additional: ["Cocktail bar", "Event venue"],
      suggestions: [],
    });
    expect(categoryCheckNotes(content)).toEqual([
      { key: "categories_note_used", values: { used: 2, limit: 9 } },
      { key: "categories_note_none" },
    ]);
  });

  it("says when every slot is taken, when there is no primary and when suggestions failed", () => {
    const content = buildCategoryCheck({
      primary: null,
      additional: Array.from({ length: 9 }, (_, i) => `Category ${i}`),
      suggestions: null,
    });
    expect(categoryCheckNotes(content).map((n) => n.key)).toEqual([
      "categories_note_no_primary",
      "categories_note_used",
      "categories_note_full",
      "categories_note_failed",
    ]);
  });
});

describe("categoryCheckPlainText", () => {
  it("lists the categories and each suggestion with its reason", () => {
    const content = buildCategoryCheck({
      primary: "Night club",
      additional: ["Cocktail bar"],
      suggestions: [
        ...SUGGESTIONS,
        {
          name: "categories/gcid:lounge",
          displayName: "Lounge",
          reason: { kind: "search", detail: "lounge business bay" },
        },
      ],
    });
    const text = categoryCheckPlainText("Category check", content, t);
    expect(text).toContain("Night club");
    expect(text).toContain("Cocktail bar");
    expect(text).toContain("Live music venue");
    expect(text).toContain("categories_reason.attribute.live_music");
    expect(text).toContain("lounge business bay");
  });

  it("shows a suggestion without a reason when this version has no words for it", () => {
    const content = buildCategoryCheck({
      primary: "Night club",
      additional: [],
      suggestions: [
        {
          name: "categories/gcid:karaoke_bar",
          displayName: "Karaoke bar",
          reason: { kind: "attribute", detail: "unknown" },
        },
      ],
    });
    const text = categoryCheckPlainText("Category check", content, t);
    expect(text).toContain("- Karaoke bar\n");
  });
});
