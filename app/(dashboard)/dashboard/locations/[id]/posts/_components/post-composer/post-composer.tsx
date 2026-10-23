"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PostImageChoice, PendingSuggestionItem } from "@/app/data/posts";
import type { PostAiTopic } from "@/lib/posts/post-ai-helpers";
import { AiWriter } from "../ai-writer";
import {
  PostTypeFields,
  type TopicType,
  type PostEventState,
  type PostOfferState,
  isEndBeforeStart,
} from "../post-type-fields";
import { SuggestionChips } from "./suggestion-chips";
import { PostSummaryField } from "./post-summary-field";
import { CtaFields } from "./cta-fields";
import { ImagePicker } from "./image-picker";
import { PublishFooter } from "./publish-footer";

interface PostComposerProps {
  locationId: string;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  /** Infinity when the plan has no monthly post limit */
  postsRemaining: number;
  postsLimit: number;
  imageChoices: PostImageChoice[];
  pendingSuggestions: PendingSuggestionItem[];
  summary: string;
  setSummary: (val: string) => void;
  selectedImageUrl: string | null;
  setSelectedImageUrl: (val: string | null) => void;
  ctaType: string;
  setCtaType: (val: string) => void;
  ctaUrl: string;
  setCtaUrl: (val: string) => void;
  suggestionId: string | null;
  setSuggestionId: (val: string | null) => void;
  topicType: TopicType;
  setTopicType: (val: TopicType) => void;
  eventData: PostEventState;
  setEventData: React.Dispatch<React.SetStateAction<PostEventState>>;
  offerData: PostOfferState;
  setOfferData: React.Dispatch<React.SetStateAction<PostOfferState>>;
  isPublishing: boolean;
  onPublish: () => Promise<void>;
}

export function PostComposer({
  locationId,
  aiWritesRemaining,
  aiWritesLimit,
  postsRemaining,
  postsLimit,
  imageChoices,
  pendingSuggestions,
  summary,
  setSummary,
  selectedImageUrl,
  setSelectedImageUrl,
  ctaType,
  setCtaType,
  ctaUrl,
  setCtaUrl,
  setSuggestionId,
  topicType,
  setTopicType,
  eventData,
  setEventData,
  offerData,
  setOfferData,
  isPublishing,
  onPublish,
}: PostComposerProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  const handleAiTopicApplied = (appliedTopic: PostAiTopic): void => {
    if (appliedTopic === "event") {
      setTopicType("EVENT");
    } else if (appliedTopic === "offer") {
      setTopicType("OFFER");
    } else if (appliedTopic === "menu" || appliedTopic === "update") {
      setTopicType("STANDARD");
    }
  };

  const isEventOrOffer = topicType === "EVENT" || topicType === "OFFER";
  const isTitleMissing = isEventOrOffer && eventData.title.trim().length === 0;
  const isDateInvalid =
    isEventOrOffer &&
    isEndBeforeStart(
      eventData.startDate,
      eventData.startTime,
      eventData.endDate,
      eventData.endTime,
    );

  let validationError: string | null = null;
  if (isTitleMissing) {
    validationError = t("error_title_required");
  } else if (isDateInvalid) {
    validationError = t("error_end_before_start");
  }

  const isOverLimit = summary.length > 1500;
  const isSummaryEmpty = summary.trim().length === 0;
  const needsUrl =
    topicType !== "OFFER" && ctaType !== "NONE" && ctaType !== "CALL";
  const isCtaInvalid = needsUrl && ctaUrl.trim().length === 0;
  const hasPostLimit = Number.isFinite(postsLimit);
  const postsLimitReached = hasPostLimit && postsRemaining <= 0;
  const canPublish =
    !isSummaryEmpty &&
    !isOverLimit &&
    !isCtaInvalid &&
    !isPublishing &&
    !postsLimitReached &&
    !validationError;

  const handleApplySuggestion = (suggestion: PendingSuggestionItem): void => {
    setSummary(suggestion.content);
    setSuggestionId(suggestion.id);
  };

  return (
    <Card className="border-border/60 bg-card/60 backdrop-blur-sm shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold tracking-tight">
          {t("composer_title")}
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          {t("composer_description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* AI Suggestions Chips */}
        <SuggestionChips
          suggestions={pendingSuggestions}
          onApply={handleApplySuggestion}
        />

        {/* Write with AI Control */}
        <AiWriter
          locationId={locationId}
          summary={summary}
          onApplyText={setSummary}
          aiWritesRemaining={aiWritesRemaining}
          aiWritesLimit={aiWritesLimit}
          onTopicApplied={handleAiTopicApplied}
        />

        {/* Post Type Selector & Event / Offer Fields */}
        <PostTypeFields
          topicType={topicType}
          onTopicTypeChange={setTopicType}
          eventData={eventData}
          onEventDataChange={setEventData}
          offerData={offerData}
          onOfferDataChange={setOfferData}
          validationError={validationError}
        />

        {/* Post Textarea */}
        <PostSummaryField summary={summary} onSummaryChange={setSummary} />

        {/* Call To Action Settings - Hidden for OFFER posts */}
        {topicType !== "OFFER" && (
          <CtaFields
            ctaType={ctaType}
            onCtaTypeChange={setCtaType}
            ctaUrl={ctaUrl}
            onCtaUrlChange={setCtaUrl}
            needsUrl={needsUrl}
          />
        )}

        {/* Image Selection Section */}
        <ImagePicker
          imageChoices={imageChoices}
          selectedImageUrl={selectedImageUrl}
          onSelectImage={setSelectedImageUrl}
        />

        {/* Publish Action with Confirm Dialog */}
        <PublishFooter
          canPublish={canPublish}
          isPublishing={isPublishing}
          hasPostLimit={hasPostLimit}
          postsLimitReached={postsLimitReached}
          postsRemaining={postsRemaining}
          postsLimit={postsLimit}
          onPublish={onPublish}
        />
      </CardContent>
    </Card>
  );
}
