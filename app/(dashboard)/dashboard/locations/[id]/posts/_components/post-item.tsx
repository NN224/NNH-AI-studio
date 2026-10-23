"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ExternalLink,
  Trash2,
  Loader2,
  Calendar,
  Copy,
  Check,
  Tag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { LocationPostDisplayItem } from "@/app/data/posts";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

interface PostItemProps {
  post: LocationPostDisplayItem;
  onDelete: (postId: string) => Promise<void>;
  isDeleting: boolean;
}

function formatEventDateRange(
  event: {
    startDate: string;
    startTime?: string;
    endDate?: string;
    endTime?: string;
  },
  locale: string,
): string {
  try {
    const parseDateTime = (dateStr: string, timeStr?: string): Date => {
      const [year, month, day] = dateStr.split("-").map(Number);
      if (timeStr && timeStr.includes(":")) {
        const [hour, minute] = timeStr.split(":").map(Number);
        return new Date(year, month - 1, day, hour, minute);
      }
      return new Date(year, month - 1, day);
    };

    const hasTime = Boolean(event.startTime || event.endTime);
    const startDate = parseDateTime(event.startDate, event.startTime);
    const endDate = event.endDate
      ? parseDateTime(event.endDate, event.endTime)
      : null;

    const options: Intl.DateTimeFormatOptions = hasTime
      ? {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "numeric",
        }
      : {
          year: "numeric",
          month: "short",
          day: "numeric",
        };

    const formatter = new Intl.DateTimeFormat(locale, options);

    if (endDate && endDate.getTime() > startDate.getTime()) {
      if (typeof formatter.formatRange === "function") {
        return formatter.formatRange(startDate, endDate);
      }
      return `${formatter.format(startDate)} – ${formatter.format(endDate)}`;
    }

    return formatter.format(startDate);
  } catch {
    return event.startDate;
  }
}

export function PostItem({
  post,
  onDelete,
  isDeleting,
}: PostItemProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const locale = useLocale();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyCoupon = async (code: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const getStatusBadge = (
    state: LocationPostDisplayItem["state"],
  ): React.JSX.Element => {
    switch (state) {
      case "LIVE":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-caption"
          >
            {t("status_live")}
          </Badge>
        );
      case "PROCESSING":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-500 text-caption"
          >
            {t("status_processing")}
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge
            variant="outline"
            className="border-destructive/30 bg-destructive/10 text-destructive text-caption"
          >
            {t("status_rejected")}
          </Badge>
        );
      case "SCHEDULED":
        return (
          <Badge
            variant="outline"
            className="border-purple-500/30 bg-purple-500/10 text-purple-400 text-caption"
          >
            {t("status_scheduled")}
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge
            variant="outline"
            className="border-muted bg-muted/40 text-muted-foreground text-caption"
          >
            {t("status_expired")}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-caption">
            {state}
          </Badge>
        );
    }
  };

  const formattedDate = new Date(
    post.publishedAt ?? post.createdAt,
  ).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-4 transition hover:border-border sm:flex-row sm:items-start sm:gap-4">
      {/* Post Thumbnail */}
      {post.imageUrl && (
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-border/40 bg-muted/30 sm:h-24 sm:w-24">
          <Image
            unoptimized={!isProxiedImageHost(post.imageUrl)}
            src={post.imageUrl}
            alt={t("image_alt")}
            fill
            sizes="96px"
            className="object-cover"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col justify-between space-y-3">
        <div className="space-y-2">
          {/* Top metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {getStatusBadge(post.state)}
              {post.topicType === "EVENT" && (
                <Badge
                  variant="outline"
                  className="border-blue-500/30 bg-blue-500/10 text-blue-500 text-caption"
                >
                  {t("badge_event")}
                </Badge>
              )}
              {post.topicType === "OFFER" && (
                <Badge
                  variant="outline"
                  className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-caption"
                >
                  {t("badge_offer")}
                </Badge>
              )}
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                {formattedDate}
              </span>
            </div>

            {/* Actions: View on Google & Delete */}
            <div className="flex items-center gap-1.5">
              {post.searchUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <a
                    href={post.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="me-1 h-3.5 w-3.5" />
                    {t("view_on_google")}
                  </a>
                </Button>
              )}

              <AlertDialog
                open={showDeleteDialog}
                onOpenChange={setShowDeleteDialog}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isDeleting}
                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="me-1 h-3.5 w-3.5" />
                        {t("delete_post")}
                      </>
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t("confirm_delete_title")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("confirm_delete_description")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => {
                        setShowDeleteDialog(false);
                        void onDelete(post.id);
                      }}
                    >
                      {t("confirm_delete_action")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Event / Offer Header with Title and Date Range */}
          {post.event && (
            <div className="space-y-1 rounded-md border border-border/50 bg-muted/20 p-2.5">
              <h4 className="text-sm font-semibold text-foreground">
                {post.event.title}
              </h4>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>{formatEventDateRange(post.event, locale)}</span>
              </p>
            </div>
          )}

          {/* Offer Coupon Code Chip with Copy Button */}
          {post.topicType === "OFFER" && post.offer?.couponCode && (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span>{post.offer.couponCode}</span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleCopyCoupon(post.offer?.couponCode ?? "")}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                aria-label={t("copy_coupon")}
              >
                {copied ? (
                  <>
                    <Check className="me-1 h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-500">{t("coupon_copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="me-1 h-3.5 w-3.5" />
                    <span>{t("copy_coupon")}</span>
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Post summary body */}
          <p className="whitespace-pre-wrap text-sm text-foreground/90">
            {post.summary}
          </p>
        </div>

        {/* CTA Button Badge / Link if present */}
        {post.callToAction && (
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 rounded border border-border/50 bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
              <span>{t("button_label_prefix")}</span>
              <span className="font-medium text-foreground">
                {post.callToAction.actionType}
              </span>
              {post.callToAction.url && (
                <a
                  href={post.callToAction.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline flex items-center gap-0.5 ms-1"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
