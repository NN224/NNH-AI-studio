"use client";

import Link from "next/link";
import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Priority } from "@/lib/audit/priorities";
import { PriorityCard } from "./PriorityCard";
import { MorePriorities } from "./MorePriorities";

interface NeedsYouQueueProps {
  priorities: Priority[];
  locationId: string;
  locationName: string;
  reviewUrl: string | null;
  auditIssueCount: number;
  needsCount: number;
  descriptionFix: React.ReactNode;
  children: React.ReactNode;
}

// One queue: the top priority (holds the page's only orange button), then the
// prepared replies and posts (children), then the smaller priorities.
export function NeedsYouQueue({
  priorities,
  locationId,
  locationName,
  reviewUrl,
  auditIssueCount,
  needsCount,
  descriptionFix,
  children,
}: NeedsYouQueueProps): React.JSX.Element {
  const t = useTranslations("overview_layout");
  const tPriority = useTranslations("overview_priority");
  const first = priorities[0];

  return (
    <section aria-labelledby="needs-you" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="needs-you"
          className="flex scroll-mt-6 items-center gap-2 text-lg font-semibold"
        >
          {t("needs_title")}
          {needsCount > 0 ? (
            <span className="rounded-full bg-ui-3 px-2 py-0.5 text-xs font-medium tabular-nums">
              {needsCount}
            </span>
          ) : null}
        </h2>
        <p className="text-sm text-muted-foreground">{t("needs_intro")}</p>
      </div>
      {first ? (
        <PriorityCard
          priority={first}
          locationId={locationId}
          locationName={locationName}
          reviewUrl={reviewUrl}
        />
      ) : (
        <Button asChild variant="outline" size="lg" className="group gap-2.5">
          <Link href={`/dashboard/locations/${locationId}/profile`}>
            <CheckCircle2 className="size-4 shrink-0 text-success" />
            <span className="flex-1">{tPriority("all_good_banner")}</span>
            <ArrowRight className="size-4 shrink-0 text-success/70 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          </Link>
        </Button>
      )}
      {/* The counted items sit together; the weekly brief follows them. */}
      <MorePriorities
        priorities={priorities}
        locationId={locationId}
        auditIssueCount={auditIssueCount}
      />
      {descriptionFix}
      {children}
    </section>
  );
}
