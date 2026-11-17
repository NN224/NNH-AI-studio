"use client";

import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import {
  categoryCheckNotes,
  categoryReasonText,
} from "@/lib/assistant/reports/categories";
import type { CategoryCheckContent } from "@/lib/assistant/reports/types";
import { Tile } from "./audit-report-body";

interface CategoryCheckReportBodyProps {
  locationId: string;
  content: CategoryCheckContent;
}

function Chip({
  name,
  primary,
}: {
  name: string;
  primary?: true;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <li
      dir="auto"
      className={
        primary === true
          ? "rounded-full bg-success-bg/10 px-2.5 py-1 text-xs font-medium text-success"
          : "rounded-full border border-border px-2.5 py-1 text-xs text-ui-9"
      }
    >
      {primary === true ? `${t("categories_primary")}: ${name}` : name}
    </li>
  );
}

function Suggestions({
  content,
  profileHref,
}: {
  content: CategoryCheckContent;
  profileHref: string;
}): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const suggestions = content.suggestions ?? [];
  if (suggestions.length === 0) return null;
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {t("categories_section_suggestions")}
      </h3>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {suggestions.map((s) => {
          const reason = categoryReasonText(s.reason, t);
          return (
            <li
              key={s.name}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3 break-inside-avoid"
            >
              <div className="min-w-40 flex-1">
                <p dir="auto" className="text-sm font-medium text-ui-11">
                  {s.name}
                </p>
                {reason !== null && (
                  <p dir="auto" className="text-xs text-ui-6">
                    {reason}
                  </p>
                )}
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="print:hidden"
              >
                <Link href={profileHref}>{t("audit_action_profile")}</Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CurrentCategories({
  content,
}: {
  content: CategoryCheckContent;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const hasCategories =
    content.primary !== null || content.additional.length > 0;
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {t("categories_section_current")}
      </h3>
      {hasCategories ? (
        <ul className="flex flex-wrap gap-2">
          {content.primary !== null && <Chip name={content.primary} primary />}
          {content.additional.map((name) => (
            <Chip key={name} name={name} />
          ))}
        </ul>
      ) : (
        <p dir="auto" className="text-sm text-ui-8">
          {t("categories_none")}
        </p>
      )}
    </section>
  );
}

/** Category check: the current categories, the Profile tab's suggestions, then plain facts. */
export function CategoryCheckReportBody({
  locationId,
  content,
}: CategoryCheckReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <div className="space-y-6">
      <p dir="auto" className="text-sm text-ui-8">
        {t("categories_intro")}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <Tile
            value={content.primary ?? t("categories_none")}
            label={t("categories_primary")}
          />
        </div>
        <Tile
          value={`${content.additional.length}/${content.limit}`}
          label={t("categories_tile_additional")}
        />
        <Tile
          value={String(content.suggestions?.length ?? 0)}
          label={t("categories_tile_suggestions")}
        />
      </div>

      <CurrentCategories content={content} />

      <Suggestions
        content={content}
        profileHref={`/dashboard/locations/${locationId}/profile`}
      />

      <ul className="space-y-1 text-sm text-ui-8">
        {categoryCheckNotes(content).map((note) => (
          <li key={note.key} dir="auto">
            {t(note.key, note.values)}
          </li>
        ))}
      </ul>
    </div>
  );
}
