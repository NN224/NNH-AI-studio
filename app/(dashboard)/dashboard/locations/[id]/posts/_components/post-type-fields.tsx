"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, Megaphone, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type TopicType = "STANDARD" | "EVENT" | "OFFER";

export interface PostEventState {
  title: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
}

export interface PostOfferState {
  couponCode: string;
  redeemOnlineUrl: string;
  termsConditions: string;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isEndBeforeStart(
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string,
): boolean {
  if (!startDate || !endDate) return false;
  if (endDate < startDate) return true;
  if (endDate === startDate && startTime && endTime) {
    return endTime < startTime;
  }
  return false;
}

interface PostTypeFieldsProps {
  topicType: TopicType;
  onTopicTypeChange: (type: TopicType) => void;
  eventData: PostEventState;
  onEventDataChange: (
    updater: (prev: PostEventState) => PostEventState,
  ) => void;
  offerData: PostOfferState;
  onOfferDataChange: (
    updater: (prev: PostOfferState) => PostOfferState,
  ) => void;
}

const POST_TYPES = [
  {
    type: "STANDARD",
    icon: Megaphone,
    labelKey: "type_update",
    hintKey: "type_update_hint",
  },
  {
    type: "EVENT",
    icon: CalendarDays,
    labelKey: "type_event",
    hintKey: "type_event_hint",
  },
  {
    type: "OFFER",
    icon: Tag,
    labelKey: "type_offer",
    hintKey: "type_offer_hint",
  },
] as const;

export function PostTypeFields({
  topicType,
  onTopicTypeChange,
  eventData,
  onEventDataChange,
  offerData,
  onOfferDataChange,
}: PostTypeFieldsProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  const isEventOrOffer = topicType === "EVENT" || topicType === "OFFER";

  const handleStartDateChange = (newStartDate: string): void => {
    onEventDataChange((prev) => {
      // If end date is empty or was identical to the previous start date, advance end date along with start
      const shouldSyncEndDate =
        !prev.endDate || prev.endDate === prev.startDate;
      return {
        ...prev,
        startDate: newStartDate,
        endDate: shouldSyncEndDate ? newStartDate : prev.endDate,
      };
    });
  };

  return (
    <div className="space-y-4">
      {/* Post type: three option cards, each with what it is for */}
      <div
        role="group"
        aria-label={t("post_type_label")}
        className="grid gap-3 sm:grid-cols-3"
      >
        {POST_TYPES.map(({ type, icon, labelKey, hintKey }) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="auto"
            onClick={() => onTopicTypeChange(type)}
            aria-pressed={topicType === type}
            className="flex-col items-start gap-2 whitespace-normal p-4 text-start"
          >
            <IconChip
              icon={icon}
              tone={topicType === type ? "brand" : "info"}
              size="sm"
            />
            <span className="text-base font-semibold">{t(labelKey)}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {/* The hint starts with the type's own name ("Update: ..."); the card title already says it. */}
              {t(hintKey).replace(/^[^:：]+[:：]\s*/, "")}
            </span>
          </Button>
        ))}
      </div>

      {/* Event and Offer Shared Fields */}
      {isEventOrOffer && (
        <div className="space-y-3.5">
          {/* Title with Counter (Max 58 chars) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="post-event-title" className="text-sm font-medium">
                {t("event_title_label")}
              </Label>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  eventData.title.length > 58
                    ? "font-semibold text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {eventData.title.length} / 58
              </span>
            </div>
            <Input
              id="post-event-title"
              value={eventData.title}
              onChange={(e) =>
                onEventDataChange((prev) => ({
                  ...prev,
                  title: e.target.value.slice(0, 58),
                }))
              }
              placeholder={t("event_title_placeholder")}
              maxLength={58}
              className="bg-background text-sm"
            />
          </div>

          {/* Dates & Times Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Start Date & Start Time */}
            <div className="space-y-1.5">
              <Label htmlFor="post-start-date" className="text-sm font-medium">
                {t("start_date_label")}
              </Label>
              <Input
                id="post-start-date"
                type="date"
                value={eventData.startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="bg-background text-sm"
              />

              <div className="pt-1">
                <Label
                  htmlFor="post-start-time"
                  className="text-xs text-muted-foreground flex items-center justify-between"
                >
                  <span>{t("start_time_label")}</span>
                  <span className="text-caption">({t("optional")})</span>
                </Label>
                <Input
                  id="post-start-time"
                  type="time"
                  value={eventData.startTime}
                  onChange={(e) =>
                    onEventDataChange((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }))
                  }
                  className="mt-1 bg-background text-sm"
                />
              </div>
            </div>

            {/* End Date & End Time */}
            <div className="space-y-1.5">
              <Label htmlFor="post-end-date" className="text-sm font-medium">
                {t("end_date_label")}
              </Label>
              <Input
                id="post-end-date"
                type="date"
                value={eventData.endDate}
                onChange={(e) =>
                  onEventDataChange((prev) => ({
                    ...prev,
                    endDate: e.target.value,
                  }))
                }
                className="bg-background text-sm"
              />

              <div className="pt-1">
                <Label
                  htmlFor="post-end-time"
                  className="text-xs text-muted-foreground flex items-center justify-between"
                >
                  <span>{t("end_time_label")}</span>
                  <span className="text-caption">({t("optional")})</span>
                </Label>
                <Input
                  id="post-end-time"
                  type="time"
                  value={eventData.endTime}
                  onChange={(e) =>
                    onEventDataChange((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }))
                  }
                  className="mt-1 bg-background text-sm"
                />
              </div>
            </div>
          </div>

          {/* Offer-Specific Fields */}
          {topicType === "OFFER" && (
            <div className="space-y-3 border-t border-border/50 pt-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="post-coupon-code"
                    className="text-sm font-medium flex items-center justify-between"
                  >
                    <span>{t("coupon_code_label")}</span>
                    <span className="text-caption text-muted-foreground font-normal">
                      ({t("optional")})
                    </span>
                  </Label>
                  <Input
                    id="post-coupon-code"
                    value={offerData.couponCode}
                    onChange={(e) =>
                      onOfferDataChange((prev) => ({
                        ...prev,
                        couponCode: e.target.value,
                      }))
                    }
                    placeholder={t("coupon_code_placeholder")}
                    className="bg-background font-mono text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="post-redeem-url"
                    className="text-sm font-medium flex items-center justify-between"
                  >
                    <span>{t("redeem_url_label")}</span>
                    <span className="text-caption text-muted-foreground font-normal">
                      ({t("optional")})
                    </span>
                  </Label>
                  <Input
                    id="post-redeem-url"
                    type="url"
                    value={offerData.redeemOnlineUrl}
                    onChange={(e) =>
                      onOfferDataChange((prev) => ({
                        ...prev,
                        redeemOnlineUrl: e.target.value,
                      }))
                    }
                    placeholder={t("redeem_url_placeholder")}
                    className="bg-background text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="post-terms"
                  className="text-sm font-medium flex items-center justify-between"
                >
                  <span>{t("terms_label")}</span>
                  <span className="text-caption text-muted-foreground font-normal">
                    ({t("optional")})
                  </span>
                </Label>
                <Textarea
                  id="post-terms"
                  value={offerData.termsConditions}
                  onChange={(e) =>
                    onOfferDataChange((prev) => ({
                      ...prev,
                      termsConditions: e.target.value,
                    }))
                  }
                  placeholder={t("terms_placeholder")}
                  rows={2}
                  className="resize-none bg-background text-sm"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
