// lib/profile/category-suggestions.ts
// Pure ranking of "additional categories worth adding", from real data only:
// the location's top monthly search terms, its attributes, and a small curated map of
// categories that venues like it commonly list. No AI and no paid API.
//
// shortcut: search terms are matched against English display names only (google_categories
// holds the AE/en catalogue), so Arabic search terms never match; upgrade by loading ar rows.

export const MAX_ADDITIONAL_CATEGORIES = 9;
const MAX_SUGGESTIONS = 5;

export type SuggestionKind = "search" | "attribute" | "related";

export interface CatalogueEntry {
  /** "categories/gcid:night_club" */
  name: string;
  displayName: string;
}

export interface CategorySuggestion extends CatalogueEntry {
  /** search: the term; attribute: a key of profile_page.suggestion_attribute; related: "". */
  reason: { kind: SuggestionKind; detail: string };
}

export interface SuggestionInput {
  primaryCategoryId: string | null;
  currentCategoryIds: readonly string[];
  catalogue: readonly CatalogueEntry[];
  /** Monthly search terms, most searched first. */
  keywords: ReadonlyArray<{ keyword: string; relevance?: string }>;
  hiddenKeywords: readonly string[];
  tagOverrides: Readonly<Record<string, string>>;
  attributes: ReadonlyArray<{
    name: string;
    values?: readonly unknown[] | null;
  }> | null;
}

/** Short gcid of a primary category id, so "categories/gcid:bar", "gcid:bar" and "bar" compare equal. */
const shortId = (id: string): string =>
  id.replace(/^categories\//, "").replace(/^gcid:/, "");

/** Related categories by primary category (short gcid). Every id exists in google_categories (AE/en). */
const RELATED_CATEGORIES: Readonly<Record<string, readonly string[]>> = {
  night_club: [
    "bar",
    "lounge",
    "dance_club",
    "event_venue",
    "live_music_venue",
  ],
  dance_club: ["night_club", "disco", "bar", "lounge", "event_venue"],
  disco: ["night_club", "dance_club", "bar", "lounge", "event_venue"],
  bar: ["cocktail_bar", "lounge", "night_club", "pub", "restaurant"],
  cocktail_bar: ["bar", "lounge", "night_club", "restaurant", "wine_bar"],
  lounge: ["bar", "cocktail_bar", "hookah_bar", "night_club", "restaurant"],
  hookah_bar: ["lounge", "cafe", "bar", "restaurant", "coffee_shop"],
  karaoke_bar: ["bar", "night_club", "lounge", "live_music_bar", "dance_club"],
  restaurant: ["bar", "cafe", "lounge", "event_venue", "catering_service"],
  cafe: [
    "coffee_shop",
    "breakfast_restaurant",
    "brunch_restaurant",
    "dessert_shop",
    "restaurant",
  ],
  coffee_shop: [
    "cafe",
    "breakfast_restaurant",
    "dessert_shop",
    "bakery",
    "brunch_restaurant",
  ],
  hotel: [
    "restaurant",
    "event_venue",
    "banquet_hall",
    "conference_center",
    "wedding_venue",
  ],
  beach_club: ["restaurant", "bar", "lounge", "event_venue", "night_club"],
  event_venue: [
    "banquet_hall",
    "wedding_venue",
    "conference_center",
    "night_club",
    "restaurant",
  ],
};

/** Attribute (short name) that is switched on -> category it implies, with its reason key. */
const ATTRIBUTE_CATEGORIES: Readonly<
  Record<string, { category: string; detail: string }>
> = {
  has_live_music: { category: "live_music_venue", detail: "live_music" },
  has_live_performances: { category: "live_music_venue", detail: "live_music" },
  has_karaoke_nights: { category: "karaoke_bar", detail: "karaoke" },
};

const SKIPPED_TAGS = new Set(["irrelevant", "competitor"]);

const tokens = (text: string): string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

function usableTerms(input: SuggestionInput): string[] {
  const hidden = new Set(
    input.hiddenKeywords.map((k) => k.trim().toLowerCase()),
  );
  return input.keywords
    .filter((k) => {
      const key = k.keyword.trim().toLowerCase();
      const tag = input.tagOverrides[key] ?? k.relevance;
      return key !== "" && !hidden.has(key) && !SKIPPED_TAGS.has(tag ?? "");
    })
    .map((k) => k.keyword.trim());
}

// Long queries are noise ("... hotel ... room ..."), so only short ones count.
const MAX_TERM_WORDS = 4;

/**
 * Per short term, the most specific categories whose every word is in the term, found
 * across the whole catalogue first: when that best match is already on the profile
 * ("night club" -> Night club), the term suggests nothing rather than a vaguer "Club".
 * Only categories related to the primary count: a search for "jbr beach club" must not
 * make a night club claim to be a beach club. Search gives the reason and the order.
 */
function searchMatches(
  terms: readonly string[],
  catalogue: readonly CatalogueEntry[],
  taken: ReadonlySet<string>,
  related: ReadonlySet<string>,
): CategorySuggestion[] {
  const words = catalogue.map((c) => ({ c, t: tokens(c.displayName) }));
  return terms.flatMap((term) => {
    const termTokens = tokens(term);
    if (termTokens.length > MAX_TERM_WORDS) return [];
    const have = new Set(termTokens);
    const hits = words.filter(
      ({ t }) => t.length > 0 && t.every((w) => have.has(w)),
    );
    const best = Math.max(0, ...hits.map(({ t }) => t.length));
    const top = hits.filter(({ t }) => t.length === best);
    if (top.some(({ c }) => taken.has(shortId(c.name)))) return [];
    return top
      .filter(({ c }) => related.has(shortId(c.name)))
      .map(({ c }) => ({
        ...c,
        reason: { kind: "search" as const, detail: term },
      }));
  });
}

export function suggestCategories(
  input: SuggestionInput,
): CategorySuggestion[] {
  const room = MAX_ADDITIONAL_CATEGORIES - input.currentCategoryIds.length;
  if (room <= 0) return [];
  const taken = new Set(
    [...input.currentCategoryIds, input.primaryCategoryId ?? ""]
      .filter((id) => id !== "")
      .map(shortId),
  );
  const allowed = input.catalogue.filter((c) => !taken.has(shortId(c.name)));
  const byId = new Map(allowed.map((c) => [shortId(c.name), c]));
  const pick = (
    id: string | undefined,
    reason: CategorySuggestion["reason"],
  ): CategorySuggestion[] => {
    const entry = id === undefined ? undefined : byId.get(id);
    return entry === undefined ? [] : [{ ...entry, reason }];
  };

  const attribute = (input.attributes ?? []).flatMap((a) => {
    const rule = ATTRIBUTE_CATEGORIES[a.name.split("/").pop() ?? ""];
    const on = (a.values ?? []).includes(true);
    return on && rule !== undefined
      ? pick(rule.category, { kind: "attribute", detail: rule.detail })
      : [];
  });
  const relatedIds =
    RELATED_CATEGORIES[shortId(input.primaryCategoryId ?? "")] ?? [];
  const related = relatedIds.flatMap((id) =>
    pick(id, { kind: "related", detail: "" }),
  );

  const seen = new Set<string>();
  return [
    ...searchMatches(
      usableTerms(input),
      input.catalogue,
      taken,
      new Set(relatedIds),
    ),
    ...attribute,
    ...related,
  ]
    .filter((s) => !seen.has(s.name) && seen.add(s.name))
    .slice(0, Math.min(MAX_SUGGESTIONS, room));
}
