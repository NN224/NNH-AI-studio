"use client";

import { useTranslations } from "next-intl";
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
  onEventDataChange: (updater: (prev: PostEventState) => PostEventState) => void;
  offerData: PostOfferState;
  onOfferDataChange: (updater: (prev: PostOfferState) => PostOfferState) => void;
  validationError?: string | null;
}

export function PostTypeFields({
  topicType,
  onTopicTypeChange,
  eventData,
  onEventDataChange,
  offerData,
  onOfferDataChange,
  validationError,
}: PostTypeFieldsProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  const isEventOrOffer = topicType === "EVENT" || topicType === "OFFER";

  const handleStartDateChange = (newStartDate: string): void => {
    onEventDataChange((prev) => {
      // If end date is empty or was identical to the previous start date, advance end date along with start
      const shouldSyncEndDate = !prev.endDate || prev.endDate === prev.startDate;
      return {
        ...prev,
        startDate: newStartDate,
        endDate: shouldSyncEndDate ? newStartDate : prev.endDate,
      };
    });
  };

  return (
    <div className="space-y-4">
      {/* Post Type Segmented Control */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">{t("post_type_label")}</Label>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-border/60 bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => onTopicTypeChange("STANDARD")}
            className={cn(
              "rounded-md py-1.5 px-3 text-xs font-medium transition",
              topicType === "STANDARD"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("type_update")}
          </button>
          <button
            type="button"
            onClick={() => onTopicTypeChange("EVENT")}
            className={cn(
              "rounded-md py-1.5 px-3 text-xs font-medium transition",
              topicType === "EVENT"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("type_event")}
          </button>
          <button
            type="button"
            onClick={() => onTopicTypeChange("OFFER")}
            className={cn(
              "rounded-md py-1.5 px-3 text-xs font-medium transition",
              topicType === "OFFER"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("type_offer")}
          </button>
        </div>

        {/* One-line hint for current post type */}
        <p className="text-xs text-muted-foreground">
          {topicType === "STANDARD" && t("type_update_hint")}
          {topicType === "EVENT" && t("type_event_hint")}
          {topicType === "OFFER" && t("type_offer_hint")}
        </p>
      </div>

      {/* Event and Offer Shared Fields */}
      {isEventOrOffer && (
        <div className="space-y-3.5 rounded-lg border border-border/60 bg-muted/20 p-3.5">
          {/* Title with Counter (Max 58 chars) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="post-event-title" className="text-sm font-medium">
                {t("event_title_label")}
              </Label>
              <span
                className={cn(
                  "text-xs",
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

          {/* Inline Validation Feedback inside fields card if invalid */}
          {validationError && (
            <p className="text-xs font-medium text-destructive">
              {validationError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
