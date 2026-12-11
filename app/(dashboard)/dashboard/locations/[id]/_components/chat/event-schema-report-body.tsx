"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { jsonLdScriptTag } from "@/lib/assistant/reports/local-business-schema";
import {
  buildEventSchema,
  needsEndTime,
  suggestedEndTime,
} from "@/lib/assistant/reports/event-schema";
import type { EventSchemaContent } from "@/lib/assistant/reports/event-types";
import { SchemaReportChecks } from "./schema-report-checks";
import {
  CheckLink,
  CopyCodeButton,
  RICH_RESULTS_TEST,
  SCHEMA_VALIDATOR,
} from "./schema-report-body";

interface EventSchemaReportBodyProps {
  locationId: string;
  content: EventSchemaContent;
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="space-y-1.5 print:hidden">
      <label htmlFor={id} dir="auto" className="text-sm font-medium text-ui-9">
        {label}
      </label>
      {children}
      <p dir="auto" className="text-xs text-ui-6">
        {hint}
      </p>
    </div>
  );
}

/** Event code for one event post: pick the post, give its page address, copy the code. */
export function EventSchemaReportBody({
  locationId,
  content,
}: EventSchemaReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const ids = { event: useId(), page: useId(), end: useId() };
  const { venue, events } = content;
  const [postId, setPostId] = useState(events[0].postId);
  const event = events.find((item) => item.postId === postId) ?? events[0];
  const [pageUrl, setPageUrl] = useState("");
  const [endTimes, setEndTimes] = useState<Record<string, string>>({});
  // The inputs only change the code shown here; nothing is saved or sent to Google.
  const endTime = endTimes[event.postId] ?? suggestedEndTime(event, venue) ?? "";
  const { jsonLd, issues } = buildEventSchema(event, venue, { pageUrl, endTime });
  const blocked = issues.some((issue) => issue.level === "error");

  return (
    <div className="space-y-5">
      <p dir="auto" className="text-sm text-ui-8">
        {t("event_schema_intro", { tag: "<head>" })}
      </p>

      {events.length > 1 && (
        <Field id={ids.event} label={t("event_schema_post_label")} hint={t("event_schema_post_hint")}>
          <Select value={event.postId} onValueChange={setPostId}>
            <SelectTrigger id={ids.event} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {events.map((item) => (
                <SelectItem key={item.postId} value={item.postId}>
                  <bdi dir="auto">{item.name || t("event_schema_untitled")}</bdi>{" "}
                  <bdi dir="ltr">{item.startDate}</bdi>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}

      <Field id={ids.page} label={t("event_schema_page_label")} hint={t("event_schema_page_hint")}>
        <Input
          id={ids.page}
          type="url"
          dir="ltr"
          inputMode="url"
          placeholder="https://"
          value={pageUrl}
          onChange={(change) => setPageUrl(change.target.value)}
        />
      </Field>

      {needsEndTime(event) && (
        <Field id={ids.end} label={t("event_schema_end_label")} hint={t("event_schema_end_hint")}>
          <Input
            id={ids.end}
            type="time"
            dir="ltr"
            value={endTime}
            onChange={(change) =>
              setEndTimes((current) => ({ ...current, [event.postId]: change.target.value }))
            }
          />
        </Field>
      )}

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
            <CopyCodeButton code={jsonLdScriptTag(jsonLd)} disabled={blocked} />
          </span>
        </div>
        <pre
          dir="ltr"
          className="max-h-96 overflow-auto rounded-lg bg-ui-2 p-3 text-start font-mono text-xs leading-relaxed text-ui-9 print:max-h-none print:overflow-visible print:whitespace-pre-wrap"
        >
          <code>{jsonLdScriptTag(jsonLd)}</code>
        </pre>
        <p dir="auto" className="text-xs text-ui-7">
          {t("event_schema_page_match_note")}
        </p>
      </Card>

      <SchemaReportChecks
        locationId={locationId}
        issues={issues}
        profileLink={issues.some((issue) => issue.key === "event_address_missing")}
      />

      <div className="space-y-3 print:hidden">
        <CheckLink href={RICH_RESULTS_TEST} label={t("schema_test")} description={t("schema_test_desc")} />
        <CheckLink
          href={SCHEMA_VALIDATOR}
          label={t("schema_validator")}
          description={t("schema_validator_desc")}
        />
      </div>
    </div>
  );
}
