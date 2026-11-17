"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import {
  CreateReportCards,
  type CreateReportProps,
} from "./create-report-cards";
import { starterCostKey, type AssistantQuotas } from "./starter-cost";
import {
  buildStarterSuggestions,
  type Suggestion,
} from "./starter-suggestions";

export interface LocationStats {
  rating: number;
  totalReviews: number;
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
  daysSinceLastPost?: number | null;
}

interface EmptyChatStateProps {
  stats?: LocationStats | null;
  locationName?: string;
  /** Kept for callers; the empty state looks the same on every tab. */
  activeTab?: string;
  onSuggestedPrompt?: (prompt: string) => void;
  upgradeRequired?: boolean;
  quotas?: AssistantQuotas;
  /** Kept for callers; the composer always lives in ChatInterface. */
  showInput?: boolean;
  /** Report tasks for the Create group; the group is hidden without them. */
  createReport?: CreateReportProps;
}

interface StarterProps {
  suggestion: Suggestion;
  disabled: boolean;
  quotas: AssistantQuotas;
  onPick: (prompt: string) => void;
}

function StarterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className="mt-8">
      <h3 dir="auto" className="mb-2 text-xs font-medium text-ui-7">
        {title}
      </h3>
      {children}
    </section>
  );
}

function StarterText({
  suggestion,
  quotas,
}: Pick<StarterProps, "suggestion" | "quotas">): React.JSX.Element {
  const tAgent = useTranslations("agent");
  const costKey = starterCostKey(suggestion.id, quotas);
  return (
    <span className="min-w-0 flex-1">
      <span dir="auto" className="block text-sm font-medium text-ui-9">
        {suggestion.title}
      </span>
      <span dir="auto" className="mt-0.5 block text-xs text-ui-6">
        {suggestion.description}
      </span>
      {costKey !== null && (
        <span dir="auto" className="mt-1 block text-xs text-ui-6">
          {tAgent(costKey)}
        </span>
      )}
    </span>
  );
}

/** The one wide row holding the view's single filled orange button. */
function UrgentRow({
  suggestion,
  disabled,
  quotas,
  onPick,
}: StarterProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <Card size="compact" className="flex-row flex-wrap items-center gap-3">
      <IconChip icon={suggestion.Icon} tone={suggestion.tone} />
      <StarterText suggestion={suggestion} quotas={quotas} />
      <Button
        type="button"
        disabled={disabled}
        onClick={() => onPick(suggestion.prompt)}
        className="w-full sm:w-auto"
      >
        {t("start")}
      </Button>
    </Card>
  );
}

function StarterButton({
  suggestion,
  disabled,
  quotas,
  onPick,
}: StarterProps): React.JSX.Element {
  return (
    <Button
      type="button"
      disabled={disabled}
      onClick={() => onPick(suggestion.prompt)}
      variant="outline"
      size="auto"
      className="flex items-start gap-3 whitespace-normal px-4 py-3 text-start"
    >
      <IconChip icon={suggestion.Icon} tone={suggestion.tone} size="sm" />
      <StarterText suggestion={suggestion} quotas={quotas} />
    </Button>
  );
}

function UpgradeLine(): React.JSX.Element {
  const tAgent = useTranslations("agent");
  return (
    <p dir="auto" className="mt-4 text-center text-sm text-ui-7">
      {tAgent("quota_reached_short")}{" "}
      <Button
        asChild
        variant="ghost"
        size="auto"
        className="text-muted-foreground hover:text-foreground"
      >
        <Link href="/pricing" className="underline-offset-4 hover:underline">
          {tAgent("upgrade_for_unlimited")}
        </Link>
      </Button>
    </p>
  );
}

export function EmptyChatState({
  stats = null,
  locationName = "",
  onSuggestedPrompt,
  upgradeRequired = false,
  quotas = { chatLimited: false, replies: null, posts: null },
  createReport,
}: EmptyChatStateProps): React.JSX.Element {
  const tAgent = useTranslations("agent");
  const tReports = useTranslations("assistant_reports");

  const name = locationName.trim();
  const rating = Number(stats?.rating ?? 0).toFixed(1);
  const total = Number(stats?.totalReviews ?? 0);
  const pending = Number(stats?.pendingReplies ?? 0);

  // The heading already names the venue, so the stats line uses the no-name wording.
  const summary =
    total === 0
      ? null
      : pending > 0
        ? tAgent("greeting_no_name_with_pending", { rating, total, pending })
        : tAgent("greeting_no_name_all_replied", { rating, total });

  const { urgent, starters } = buildStarterSuggestions(
    {
      negativeUnreplied: stats?.negativeUnreplied,
      pendingReplies: stats?.pendingReplies,
      daysSinceLastPost: stats?.daysSinceLastPost,
      rating: stats?.rating,
      totalReviews: stats?.totalReviews,
    },
    (key, params) => tAgent(key, params),
  );
  const starterProps = {
    disabled: upgradeRequired,
    quotas,
    onPick: (prompt: string): void => onSuggestedPrompt?.(prompt),
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <h2
          dir="auto"
          className="text-center text-2xl font-semibold text-ui-12 text-balance"
        >
          {name !== ""
            ? tAgent("empty_title", { name })
            : tAgent("empty_title_no_name")}
        </h2>
        {summary !== null && (
          <p dir="auto" className="mt-2 text-center text-sm text-ui-7">
            {summary}
          </p>
        )}

        {urgent !== null && (
          <StarterGroup title={tReports("group_needs_you")}>
            <UrgentRow suggestion={urgent} {...starterProps} />
          </StarterGroup>
        )}

        <StarterGroup title={tReports("group_ask")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {starters.map((suggestion) => (
              <StarterButton
                key={suggestion.id}
                suggestion={suggestion}
                {...starterProps}
              />
            ))}
          </div>
        </StarterGroup>

        {createReport !== undefined && (
          <StarterGroup title={tReports("group_create")}>
            <CreateReportCards {...createReport} />
          </StarterGroup>
        )}

        <p dir="auto" className="mt-6 flex items-start gap-2 text-xs text-ui-6">
          <ShieldCheck
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          {tAgent("trust_line")}
        </p>

        {upgradeRequired && <UpgradeLine />}
      </div>
    </div>
  );
}
