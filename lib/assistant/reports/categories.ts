// lib/assistant/reports/categories.ts
// The "Category check" report: the venue's current Google categories and the Profile tab's own
// suggestions with their reasons. Pure, no AI. Never advises a change; states facts only.
import {
  MAX_ADDITIONAL_CATEGORIES,
  type CategorySuggestion,
} from "@/lib/profile/category-suggestions";
import type { AuditTranslate } from "./audit-text";
import type { CategoryCheckContent } from "./types";

interface CategoryCheckInput {
  primary: string | null;
  additional: readonly string[];
  /** The Profile tab's suggestions; null when they could not be loaded. */
  suggestions: readonly CategorySuggestion[] | null;
}

type Suggestion = NonNullable<CategoryCheckContent["suggestions"]>[number];

export function buildCategoryCheck(
  input: CategoryCheckInput,
): CategoryCheckContent {
  const primary = input.primary?.trim() ?? "";
  const additional = [
    ...new Set(input.additional.map((name) => name.trim())),
  ].filter((name) => name !== "");
  return {
    primary: primary === "" ? null : primary,
    additional,
    limit: MAX_ADDITIONAL_CATEGORIES,
    suggestions:
      input.suggestions?.map((s) => ({
        name: s.displayName,
        reason: { kind: s.reason.kind, detail: s.reason.detail },
      })) ?? null,
  };
}

interface CategoryNote {
  key: string;
  values?: Record<string, number>;
}

/** Plain facts about the categories, in display order. */
export function categoryCheckNotes(
  content: CategoryCheckContent,
): CategoryNote[] {
  const used = content.additional.length;
  return [
    ...(content.primary === null
      ? [{ key: "categories_note_no_primary" }]
      : []),
    { key: "categories_note_used", values: { used, limit: content.limit } },
    ...(used >= content.limit ? [{ key: "categories_note_full" }] : []),
    ...(content.suggestions === null
      ? [{ key: "categories_note_failed" }]
      : content.suggestions.length === 0 && used < content.limit
        ? [{ key: "categories_note_none" }]
        : []),
  ];
}

/** The Profile tab's reason for a suggestion, or null when this version has no words for it. */
export function categoryReasonText(
  reason: Suggestion["reason"],
  t: AuditTranslate,
): string | null {
  if (reason.kind === "search") {
    return t("categories_reason.search", { term: reason.detail });
  }
  const key =
    reason.kind === "attribute"
      ? `categories_reason.attribute.${reason.detail}`
      : "categories_reason.related";
  return t.has(key) ? t(key) : null;
}

/** The whole report as plain text, for the viewer's Copy button. */
export function categoryCheckPlainText(
  title: string,
  content: CategoryCheckContent,
  t: AuditTranslate,
): string {
  const current = [
    t("categories_section_current"),
    `${t("categories_primary")}: ${content.primary ?? t("categories_none")}`,
    `${t("categories_additional")}: ${content.additional.join(", ") || t("categories_none")}`,
  ].join("\n");
  const suggestions = (content.suggestions ?? []).map((s) => {
    const reason = categoryReasonText(s.reason, t);
    return reason === null ? `- ${s.name}` : `- ${s.name}: ${reason}`;
  });
  return [
    title,
    t("categories_intro"),
    current,
    suggestions.length === 0
      ? ""
      : [t("categories_section_suggestions"), ...suggestions].join("\n"),
    categoryCheckNotes(content)
      .map((note) => t(note.key, note.values))
      .join("\n"),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}
