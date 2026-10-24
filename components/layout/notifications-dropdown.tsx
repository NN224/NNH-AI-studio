"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

// Notifications Dropdown
export function NotificationsDropdown(): React.JSX.Element {
  const t = useTranslations("header");
  const [unreadCount, setUnreadCount] = useState(0);
  interface ReviewNotification {
    id: string;
    reviewerName: string;
    locationName: string;
    comment: string | null;
    rating: number;
    reviewDate: Date;
  }
  const [recentReviews, setRecentReviews] = useState<ReviewNotification[]>([]);

  useEffect(() => {
    async function fetchNotifications(): Promise<void> {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          // Get reviews from last 7 days
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

          const { data: reviews, count } = await supabase
            .from("reviews")
            .select(
              `
              id,
              reviewer_name,
              star_rating,
              comment,
              created_at,
              location:locations(location_name)
            `,
              { count: "exact" },
            )
            .gte("created_at", sevenDaysAgo.toISOString())
            .order("created_at", { ascending: false })
            .limit(5);

          setRecentReviews(
            (reviews || []).map(
              (r: {
                id: string;
                reviewer_name: string;
                star_rating: number;
                comment: string | null;
                created_at: string;
                location: { location_name: string }[] | null;
              }) => ({
                id: r.id,
                reviewerName: r.reviewer_name,
                locationName: (r.location?.[0]?.location_name ?? "").toString(),
                comment: r.comment,
                rating: r.star_rating,
                reviewDate: new Date(r.created_at),
              }),
            ),
          );
          setUnreadCount(count ?? 0);
        }
      } catch (error) {
        logError("Failed to fetch notifications:", error);
      }
    }

    void fetchNotifications();
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-10 w-10 rounded-full text-ui-7 hover:text-ui-12 hover:bg-ui-12/10 transition-all"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -end-0.5 h-5 w-5 rounded-full bg-primary text-2xs font-bold text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/50">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="end">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t("notifications")}</span>
          {unreadCount > 0 && (
            <span className="text-xs text-ui-6">
              {t("new_this_week", { count: unreadCount })}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {recentReviews.length === 0 ? (
          <div className="py-6 text-center">
            <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-ui-6">{t("no_notifications")}</p>
          </div>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {recentReviews.map((review) => (
              <DropdownMenuItem key={review.id} asChild>
                <Link
                  href="/dashboard/locations"
                  className="flex items-start gap-3 p-3 cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium shrink-0",
                      review.rating >= 4
                        ? "bg-success-bg/10 text-success"
                        : review.rating >= 3
                          ? "bg-warning-bg/10 text-warning"
                          : "bg-danger-bg/10 text-danger",
                    )}
                  >
                    {review.rating}★
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ui-12 truncate">
                      {(review.reviewerName ?? "").trim() !== ""
                        ? review.reviewerName
                        : "Anonymous"}
                    </p>
                    {review.locationName && (
                      <p className="text-xs text-ui-6 truncate">
                        {review.locationName}
                      </p>
                    )}
                    {review.comment !== null &&
                      review.comment !== undefined &&
                      review.comment !== "" && (
                        <p className="text-xs text-ui-7 truncate mt-0.5">
                          &quot;{review.comment.slice(0, 50)}...&quot;
                        </p>
                      )}
                  </div>
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href="/dashboard/locations"
            className="w-full text-center text-sm text-brand hover:underline cursor-pointer"
          >
            {t("view_locations")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
