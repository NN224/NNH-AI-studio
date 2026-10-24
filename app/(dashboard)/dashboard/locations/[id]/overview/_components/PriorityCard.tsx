"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowRight, Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewLinkPanel } from "@/components/locations/review-link-panel";
import type { Priority } from "@/lib/audit/priorities";
import { cn } from "@/lib/utils";

interface PriorityCardProps {
  priority: Priority;
  locationId: string;
  locationName: string;
  reviewUrl: string | null;
}

function getDaysSinceDate(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return null;
  const diffMs = Date.now() - parsed;
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function getPriorityContent(
  priority: Priority,
  t: (key: string, values?: Record<string, string | number>) => string,
): { headline: string; why: string } {
  const { action, signal } = priority;

  switch (action) {
    case "reply_negative": {
      const count = signal.value ?? 1;
      return {
        headline: t("reply_negative_headline", { count }),
        why: t("reply_negative_why"),
      };
    }

    case "review_link": {
      const days = getDaysSinceDate(signal.newestDate) ?? signal.daysSince;
      return {
        headline:
          days !== null && days > 0
            ? t("review_link_headline_days", { days })
            : t("review_link_headline_30d"),
        why: t("review_link_why"),
      };
    }

    case "performance": {
      const change = Math.abs(Math.round(signal.change ?? 0));
      return {
        headline: t("performance_headline", { change }),
        why: t("performance_why"),
      };
    }

    case "reconnect":
      return {
        headline: t("reconnect_headline"),
        why: t("reconnect_why"),
      };

    case "post": {
      const days = signal.daysSince;
      return {
        headline:
          days !== null && days > 0
            ? t("post_headline_days", { days })
            : t("post_headline_generic"),
        why: t("post_why"),
      };
    }

    case "photos": {
      const days = signal.daysSince;
      const count = signal.value;
      let headline = t("photos_headline_generic");
      if (days !== null && days > 0) {
        headline = t("photos_headline_days", { days });
      } else if (count !== null && count < 10) {
        headline = t("photos_headline_count", { count });
      }
      return {
        headline,
        why: t("photos_why"),
      };
    }

    case "reviews": {
      const count = signal.value;
      return {
        headline:
          count !== null && count > 0
            ? t("reviews_headline_count", { count })
            : t("reviews_headline_generic"),
        why: t("reviews_why"),
      };
    }

    case "profile":
      return {
        headline: t("profile_headline"),
        why: t("profile_why"),
      };

    default:
      return {
        headline: t("profile_headline"),
        why: t("profile_why"),
      };
  }
}

function getActionLabel(
  action: Priority["action"],
  t: (key: string) => string,
): string {
  switch (action) {
    case "post":
      return t("action_create_post");
    case "photos":
      return t("action_upload_photos");
    case "reconnect":
      return t("action_reconnect");
    case "reviews":
      return t("action_view_reviews");
    case "profile":
      return t("action_complete_profile");
    default:
      return t("action_view_solution");
  }
}

export function PriorityCard({
  priority,
  locationId,
  locationName,
  reviewUrl,
}: PriorityCardProps): React.JSX.Element {
  const t = useTranslations("overview_priority");
  const isCritical = priority.severity === "critical";
  const { headline, why } = getPriorityContent(priority, t);
  const tone = isCritical ? "text-danger" : "text-warning";

  return (
    <Card size="compact" className="gap-4 p-5 lg:p-6">
      {/* Header / Severity: quiet badges, the status shows in the icon */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant="outline" className="uppercase tracking-wide">
          {isCritical ? (
            <Flame className={cn("size-3.5", tone)} />
          ) : (
            <AlertTriangle className={cn("size-3.5", tone)} />
          )}
          {t("card_label")}
        </Badge>
        <Badge variant="outline">
          {isCritical ? t("severity_critical") : t("severity_warning")}
        </Badge>
      </div>

      {/* Headline & Why it matters */}
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-ui-12 tracking-tight leading-snug">
          {headline}
        </h2>
        <p className="text-sm sm:text-base text-ui-8 leading-relaxed max-w-3xl">
          {why}
        </p>
      </div>

      {/* Solution: the page's one orange button */}
      <div className="pt-2">
        {priority.action === "review_link" ? (
          reviewUrl ? (
            <ReviewLinkPanel
              variant="compact"
              reviewUrl={reviewUrl}
              locationName={locationName}
            />
          ) : (
            <Button asChild>
              <Link href={`/dashboard/locations/${locationId}/audit`}>
                {t("action_open_audit")}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </Button>
          )
        ) : priority.action === "reply_negative" ? (
          <Button asChild>
            <Link href={`/dashboard/locations/${locationId}/reviews`}>
              {t("action_reply_now")}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </Button>
        ) : priority.action === "performance" ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link href={`/dashboard/locations/${locationId}/posts`}>
                {t("action_create_post")}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={priority.href}>{t("action_see_performance")}</Link>
            </Button>
          </div>
        ) : (
          <Button asChild>
            <Link href={priority.href}>
              {getActionLabel(priority.action, t)}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </Button>
        )}
      </div>
    </Card>
  );
}
