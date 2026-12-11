"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { jsonLdScriptTag } from "@/lib/assistant/reports/local-business-schema";
import { homepageGraph } from "@/lib/assistant/reports/schema-graph";
import type { SchemaReportContent } from "@/lib/assistant/reports/types";
import { toast } from "sonner";
import { SchemaReportChecks } from "./schema-report-checks";
import { SchemaDetailsUsed } from "./schema-details-used";

export const RICH_RESULTS_TEST = "https://search.google.com/test/rich-results";
export const SCHEMA_VALIDATOR = "https://validator.schema.org/";

interface SchemaReportBodyProps {
  locationId: string;
  content: SchemaReportContent;
}

export function CopyCodeButton({
  code,
  disabled,
}: {
  code: string;
  disabled: boolean;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return (): void => clearTimeout(timer);
  }, [copied]);

  const copy = async (): Promise<void> => {
    if (await copyTextToClipboard(code)) setCopied(true);
    else toast.error(t("copy_failed"));
  };

  return (
    <Button
      type="button"
      variant="soft"
      size="sm"
      disabled={disabled}
      onClick={() => void copy()}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? t("copied") : t("copy_code")}</span>
    </Button>
  );
}

export function CheckLink({
  href,
  label,
  description,
}: {
  href: string;
  label: string;
  description: string;
}): React.JSX.Element {
  return (
    <div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline"
      >
        {label}
        <ExternalLink className="size-3.5" aria-hidden="true" />
      </a>
      <p dir="auto" className="mt-1 text-xs text-ui-6">
        {description}
      </p>
    </div>
  );
}

/** Reports saved before the checks existed only list missing profile fields. */
function LegacyMissing({
  locationId,
  missing,
}: {
  locationId: string;
  missing: SchemaReportContent["missing"];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <section className="rounded-lg border border-border p-4">
      <h3 dir="auto" className="text-sm font-medium text-ui-9">
        {t("schema_missing_title")}
      </h3>
      <p dir="auto" className="mt-1 text-xs text-ui-6">
        {t("schema_missing_desc")}
      </p>
      <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-ui-8">
        {missing.map((key) => (
          <li key={key} dir="auto">
            {t(`schema_missing_${key}`)}
          </li>
        ))}
      </ul>
      <Button asChild variant="outline" size="sm" className="mt-3 print:hidden">
        <Link href={`/dashboard/locations/${locationId}/profile`}>
          {t("open_profile")}
        </Link>
      </Button>
    </section>
  );
}

/** Website schema code: the name check, the code to paste, what was used, what to fix, how to test. */
export function SchemaReportBody({
  locationId,
  content,
}: SchemaReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const nameId = useId();
  const profileName =
    typeof content.jsonLd.name === "string" ? content.jsonLd.name : "";
  const [name, setName] = useState(profileName);
  // The name field only changes the code shown here; nothing is saved or sent to Google.
  const jsonLd =
    name.trim() === "" ? content.jsonLd : { ...content.jsonLd, name: name.trim() };
  const code = jsonLdScriptTag(homepageGraph(jsonLd));
  const blocked = content.issues.some((issue) => issue.level === "error");
  const legacy = content.issues.length === 0 && content.missing.length > 0;

  return (
    <div className="space-y-5">
      <p dir="auto" className="text-sm text-ui-8">
        {t("schema_intro", { tag: "<head>" })}
      </p>

      <div className="space-y-1.5 print:hidden">
        <label htmlFor={nameId} dir="auto" className="text-sm font-medium text-ui-9">
          {t("schema_name_label")}
        </label>
        <Input
          id={nameId}
          dir="auto"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <p dir="auto" className="text-xs text-ui-6">
          {t("schema_name_hint")}
        </p>
      </div>

      <Card size="compact" className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 dir="auto" className="text-sm font-medium text-ui-9">
            {t("schema_code_label")}
          </h3>
          <span className="flex items-center gap-2 print:hidden">
            {blocked && (
              <span dir="auto" className="text-xs text-danger">
                {t("schema_copy_blocked")}
              </span>
            )}
            <CopyCodeButton code={code} disabled={blocked} />
          </span>
        </div>
        <pre
          dir="ltr"
          className="max-h-96 overflow-auto rounded-lg bg-ui-2 p-3 text-start font-mono text-xs leading-relaxed text-ui-9 print:max-h-none print:overflow-visible print:whitespace-pre-wrap"
        >
          <code>{code}</code>
        </pre>
        <p dir="auto" className="text-xs text-ui-7">
          {t("schema_page_match_note")}
        </p>
      </Card>

      {legacy ? (
        <LegacyMissing locationId={locationId} missing={content.missing} />
      ) : (
        <SchemaReportChecks locationId={locationId} issues={content.issues} />
      )}

      <SchemaDetailsUsed used={content.used} sourceSyncedAt={content.sourceSyncedAt} />

      <div className="space-y-3 print:hidden">
        <CheckLink
          href={RICH_RESULTS_TEST}
          label={t("schema_test")}
          description={t("schema_test_desc")}
        />
        <CheckLink
          href={SCHEMA_VALIDATOR}
          label={t("schema_validator")}
          description={t("schema_validator_desc")}
        />
      </div>
    </div>
  );
}
