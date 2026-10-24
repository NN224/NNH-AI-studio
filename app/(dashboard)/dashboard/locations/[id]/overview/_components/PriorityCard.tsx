"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 lg:p-6 transition-all",
        isCritical
          ? "border-danger-border/30 bg-gradient-to-br from-danger-bg/30 via-ui-2/90 to-ui-1 shadow-lg shadow-danger-bg/20"
          : "border-warning-border/30 bg-gradient-to-br from-warning-bg/25 via-ui-2/90 to-ui-1 shadow-lg shadow-warning-bg/20",
      )}
    >
      {/* Decorative top accent line */}
      <div
        className={cn(
          "absolute top-0 inset-x-0 h-1",
          isCritical
            ? "bg-gradient-to-r from-danger-bg via-brand-500 to-danger-bg"
            : "bg-gradient-to-r from-warning-bg via-warning-bg to-warning-bg",
        )}
      />

      <div className="flex flex-col gap-4">
        {/* Header / Severity Badge */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide uppercase",
                isCritical
                  ? "bg-danger-bg/15 text-danger border border-danger-border/30"
                  : "bg-warning-bg/15 text-warning border border-warning-border/30",
              )}
            >
              {isCritical ? (
                <Flame className="w-3.5 h-3.5 text-danger" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-warning" />
              )}
              {t("card_label")}
            </span>
          </div>

          <span
            className={cn(
              "text-xs font-medium px-2 py-0.5 rounded-md",
              isCritical
                ? "text-danger bg-danger-bg/10"
                : "text-warning bg-warning-bg/10",
            )}
          >
            {isCritical ? t("severity_critical") : t("severity_warning")}
          </span>
        </div>

        {/* Headline & Why it matters */}
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-ui-12 tracking-tight leading-snug">
            {headline}
          </h2>
          <p className="text-sm sm:text-base text-ui-8 dark:text-ui-8 leading-relaxed max-w-3xl">
            {why}
          </p>
        </div>

        {/* Solution Area */}
        <div className="pt-2">
          {priority.action === "review_link" ? (
            reviewUrl ? (
              <ReviewLinkPanel
                variant="compact"
                reviewUrl={reviewUrl}
                locationName={locationName}
              />
            ) : (
              <Button
                asChild
                className="bg-warning-bg hover:bg-warning-bg/90 text-ui-12 font-medium"
              >
                <Link href={`/dashboard/locations/${locationId}/audit`}>
                  {t("action_open_audit")}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              </Button>
            )
          ) : priority.action === "reply_negative" ? (
            <Button
              asChild
              className="bg-danger-bg hover:bg-danger-bg/90 text-ui-12 font-medium"
            >
              <Link href={`/dashboard/locations/${locationId}/reviews`}>
                {t("action_reply_now")}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </Button>
          ) : priority.action === "performance" ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                asChild
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                <Link href={`/dashboard/locations/${locationId}/posts`}>
                  {t("action_create_post")}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-ui-12/10 hover:bg-ui-12/5 text-ui-9"
              >
                <Link href={priority.href}>{t("action_see_performance")}</Link>
              </Button>
            </div>
          ) : (
            <Button
              asChild
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
            >
              <Link href={priority.href}>
                {getActionLabel(priority.action, t)}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
