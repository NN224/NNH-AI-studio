"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import type { SchemaSourceField } from "@/lib/assistant/reports/schema-checks";

interface SchemaDetailsUsedProps {
  used: SchemaSourceField[];
  sourceSyncedAt: string | null;
}

/** Which profile details the code was built from, and how fresh they were. */
export function SchemaDetailsUsed({
  used,
  sourceSyncedAt,
}: SchemaDetailsUsedProps): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const format = useFormatter();
  if (used.length === 0) return null;

  return (
    <section className="rounded-lg border border-border p-4">
      <h3 dir="auto" className="text-sm font-medium text-ui-9">
        {t("schema_used_title")}
      </h3>
      {sourceSyncedAt !== null && (
        <p dir="auto" className="mt-1 text-xs text-ui-6">
          {t("schema_synced_at", {
            date: format.dateTime(new Date(sourceSyncedAt), {
              dateStyle: "medium",
              timeStyle: "short",
            }),
          })}
        </p>
      )}
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {used.map((field) => (
          <li key={field} className="flex items-center gap-2 text-sm text-ui-8">
            <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
            <span dir="auto">{t(`schema_used_${field}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
