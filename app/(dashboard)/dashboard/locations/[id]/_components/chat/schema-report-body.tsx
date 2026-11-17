"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink, Info } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { jsonLdScriptTag } from "@/lib/assistant/reports/local-business-schema";
import type { SchemaReportContent } from "@/lib/assistant/reports/types";
import { toast } from "sonner";

const RICH_RESULTS_TEST = "https://search.google.com/test/rich-results";

interface SchemaReportBodyProps {
  locationId: string;
  content: SchemaReportContent;
}

function CopyCodeButton({ code }: { code: string }): React.JSX.Element {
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
    <Button type="button" variant="soft" size="sm" onClick={() => void copy()}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? t("copied") : t("copy_code")}</span>
    </Button>
  );
}

/** Website schema code: what it is, the code to paste, what the profile lacks, how to check it. */
export function SchemaReportBody({
  locationId,
  content,
}: SchemaReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const code = jsonLdScriptTag(content.jsonLd);

  return (
    <div className="space-y-5">
      <p dir="auto" className="text-sm text-ui-8">
        {t("schema_intro", { tag: "<head>" })}
      </p>

      <Card size="compact" className="gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 dir="auto" className="text-sm font-medium text-ui-9">
            {t("schema_code_label")}
          </h3>
          <span className="print:hidden">
            <CopyCodeButton code={code} />
          </span>
        </div>
        <pre
          dir="ltr"
          className="max-h-96 overflow-auto rounded-lg bg-ui-2 p-3 text-start font-mono text-xs leading-relaxed text-ui-9 print:max-h-none print:overflow-visible print:whitespace-pre-wrap"
        >
          <code>{code}</code>
        </pre>
      </Card>

      <p dir="auto" className="flex items-start gap-2 text-sm text-ui-7">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
        {t("schema_name_note")}
      </p>

      {content.missing.length > 0 && (
        <section className="rounded-lg border border-border p-4">
          <h3 dir="auto" className="text-sm font-medium text-ui-9">
            {t("schema_missing_title")}
          </h3>
          <p dir="auto" className="mt-1 text-xs text-ui-6">
            {t("schema_missing_desc")}
          </p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-ui-8">
            {content.missing.map((key) => (
              <li key={key} dir="auto">
                {t(`schema_missing_${key}`)}
              </li>
            ))}
          </ul>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-3 print:hidden"
          >
            <Link href={`/dashboard/locations/${locationId}/profile`}>
              {t("open_profile")}
            </Link>
          </Button>
        </section>
      )}

      <div className="print:hidden">
        <a
          href={RICH_RESULTS_TEST}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline"
        >
          {t("schema_test")}
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
        <p dir="auto" className="mt-1 text-xs text-ui-6">
          {t("schema_test_desc")}
        </p>
      </div>
    </div>
  );
}
