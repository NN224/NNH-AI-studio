"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Check,
  Lock,
  MapPin,
  Star,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { VenueCheckResponse } from "@/app/api/places/venue-check/route";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const STALE_GAP_DAYS = 7;
const FRESH_DAYS = 14;
const OWNER_ONLY_ITEMS = [
  "replies",
  "posts",
  "services",
  "description",
] as const;

interface Line {
  id: string;
  good: boolean;
  text: string;
}

function Mark({ good }: { good: boolean }): React.JSX.Element {
  return (
    <span
      className={cn(
        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
        good ? "bg-success-bg/10 text-success" : "bg-danger-bg/10 text-danger",
      )}
    >
      {good ? (
        <Check className="size-3" strokeWidth={3} />
      ) : (
        <X className="size-3" strokeWidth={3} />
      )}
    </span>
  );
}

export function VenueCheckResult({
  result,
  onReset,
}: {
  result: VenueCheckResponse;
  onReset: () => void;
}): React.JSX.Element {
  const t = useTranslations("landing_v2.check");
  const c = result.comparison;

  const differences: Line[] = [];
  if (c !== null) {
    if (c.isInTop) {
      differences.push({ id: "top", good: true, text: t("diff_in_top") });
    } else {
      differences.push({
        id: "reviews",
        good: false,
        text: t("diff_reviews", {
          top: c.topAverageReviews,
          you: result.reviewCount,
        }),
      });
    }
    if (
      c.areaAverageRating !== null &&
      result.rating !== null &&
      result.rating !== c.areaAverageRating
    ) {
      const above = result.rating > c.areaAverageRating;
      differences.push({
        id: "rating",
        good: above,
        text: t(above ? "diff_rating_above" : "diff_rating_below", {
          you: result.rating.toFixed(1),
          area: c.areaAverageRating.toFixed(1),
        }),
      });
    }
    if (c.newestReviewDays !== null) {
      const you = c.newestReviewDays;
      const behind =
        c.topNewestReviewDays !== null &&
        you - c.topNewestReviewDays > STALE_GAP_DAYS;
      const fresh = you <= FRESH_DAYS;
      differences.push({
        id: "fresh",
        good: !behind && fresh,
        text: behind
          ? t("diff_fresh_behind", { you, top: c.topNewestReviewDays ?? 0 })
          : t(fresh ? "diff_fresh_ok" : "diff_fresh_old", { you }),
      });
    }
  }

  const basics: Line[] = [
    ...(result.businessStatus === "CLOSED_TEMPORARILY"
      ? [{ id: "status", good: false, text: t("check_status_closed") }]
      : []),
    {
      id: "hours",
      good: result.hasHours,
      text: t(result.hasHours ? "check_hours_pass" : "check_hours_fail"),
    },
    {
      id: "website",
      good: result.hasWebsite,
      text: t(result.hasWebsite ? "check_website_pass" : "check_website_fail"),
    },
    {
      id: "phone",
      good: result.hasPhone,
      text: t(result.hasPhone ? "check_phone_pass" : "check_phone_fail"),
    },
    {
      id: "photos",
      good: result.photoCount >= 10,
      text: t(
        result.photoCount >= 10 ? "check_photos_pass" : "check_photos_fail",
      ),
    },
  ];

  // The venue's own row sits among the leaders so the gap is visible at a glance.
  const rows =
    c === null
      ? []
      : [
          ...c.top.map((n) => ({
            key: n.placeId,
            name: n.name,
            reviews: n.reviewCount,
            rating: n.rating,
            you: false,
          })),
          {
            key: "you",
            name: t("you"),
            reviews: result.reviewCount,
            rating: result.rating,
            you: true,
          },
        ].sort((a, b) => b.reviews - a.reviews);
  const maxReviews = Math.max(1, ...rows.map((r) => r.reviews));

  return (
    <Card size="compact" className="@container w-full p-5 text-start md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3
            className="line-clamp-2 text-xl font-bold text-ui-12 md:text-2xl"
            dir="auto"
          >
            {result.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ui-7">
            <MapPin className="size-3.5 shrink-0 text-ui-6" />
            <span className="truncate">{result.address}</span>
          </p>
          {result.rating !== null && (
            <p className="mt-2 flex items-center gap-1 text-sm text-ui-12">
              <Star
                className="size-4 fill-warning-bg text-warning"
                aria-hidden="true"
              />
              <span className="font-semibold">{result.rating.toFixed(1)}</span>
              <span className="text-xs text-ui-7">
                ({t("reviews_count", { count: result.reviewCount })})
              </span>
            </p>
          )}
        </div>
        {c !== null && (
          <div className="shrink-0 text-center">
            <p className="text-3xl font-bold text-ui-12">
              #{c.reviewRank}
              <span className="text-base font-medium text-ui-6">
                {" "}
                / {c.total}
              </span>
            </p>
            <p className="mt-0.5 text-caption text-ui-7">{t("rank_badge")}</p>
          </div>
        )}
      </div>

      {/* Wide: comparison on one side, basics, locked checks and the next step on the other */}
      <div className="grid gap-x-10 @3xl:grid-cols-2">
        <div>
          {c !== null ? (
            <section className="mt-5 border-t border-ui-12/5 pt-5">
              <h4 className="text-sm font-semibold text-ui-12">
                {t("section_neighbours")}
              </h4>
              <p className="mt-1 text-sm text-ui-8">
                {t("rank_sentence", {
                  rank: c.reviewRank,
                  total: c.total,
                  category: t(`category.${c.type}`),
                })}
              </p>
              <ul className="mt-4 space-y-2.5">
                {rows.map((row) => (
                  <li
                    key={row.key}
                    className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-xs @3xl:grid-cols-[minmax(0,13rem)_1fr_auto]"
                  >
                    <span
                      className={cn(
                        "truncate",
                        row.you ? "font-semibold text-ui-12" : "text-ui-7",
                      )}
                      dir="auto"
                    >
                      {row.name}
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-ui-3">
                      <span
                        className={cn(
                          "block h-full rounded-full",
                          row.you ? "bg-primary" : "bg-ui-6",
                        )}
                        style={{
                          width: `${Math.max(3, (row.reviews / maxReviews) * 100)}%`,
                        }}
                      />
                    </span>
                    <span
                      className={cn(
                        "tabular-nums",
                        row.you ? "text-ui-12" : "text-ui-7",
                      )}
                    >
                      {row.reviews.toLocaleString("en")}
                      {row.rating !== null && (
                        <span className="text-ui-6">
                          {" "}
                          · {row.rating.toFixed(1)}★
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 space-y-2">
                {differences.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-start gap-2.5 text-sm text-ui-8"
                  >
                    {d.good ? (
                      <TrendingUp className="mt-0.5 size-4 shrink-0 text-success" />
                    ) : (
                      <TrendingDown className="mt-0.5 size-4 shrink-0 text-danger" />
                    )}
                    <span>{d.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="mt-5 border-t border-ui-12/5 pt-5 text-sm text-ui-7">
              {t("no_comparison")}
            </p>
          )}
        </div>
        <div>
          <section className="mt-5 border-t border-ui-12/5 pt-5">
            <h4 className="text-sm font-semibold text-ui-12">
              {t("section_basics")}
            </h4>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {basics.map((b) => (
                <li
                  key={b.id}
                  className="flex items-start gap-2.5 text-xs text-ui-8"
                >
                  <Mark good={b.good} />
                  <span>{b.text}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-5 border-t border-ui-12/5 pt-5">
            <h4 className="text-sm font-semibold text-ui-12">
              {t("section_owner_only")}
            </h4>
            <p className="mt-1 text-xs text-ui-7">{t("owner_only_note")}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {OWNER_ONLY_ITEMS.map((id) => (
                <li
                  key={id}
                  className="flex items-center gap-2 text-xs text-ui-8"
                >
                  <Lock className="size-3.5 shrink-0 text-ui-6" />
                  {t(`owner_only.${id}`)}
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ui-12/5 pt-5">
            <Button
              asChild
              variant="default"
              size="lg"
              className="w-full sm:w-auto rounded-xl"
            >
              <Link
                href={`/signup?place=${encodeURIComponent(result.placeId)}`}
              >
                {t("connect_cta")}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={onReset}
              className="text-muted-foreground hover:text-foreground"
            >
              {t("check_another")}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
