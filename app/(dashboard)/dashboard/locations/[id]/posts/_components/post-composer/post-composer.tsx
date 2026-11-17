"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Image as ImageIcon,
  Lightbulb,
  MousePointerClick,
  PenLine,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { PostImageChoice, PendingSuggestionItem } from "@/app/data/posts";
import type { PostAiTopic } from "@/lib/posts/post-ai-helpers";
import { AiWriter } from "../ai-writer";
import { focusPostText } from "../focus-post-text";
import type { IdeaLanguage, ReadyPostIdea } from "@/lib/posts/ready-post-ideas";
import {
  PostTypeFields,
  type TopicType,
  type PostEventState,
  type PostOfferState,
  isEndBeforeStart,
} from "../post-type-fields";
import { ComposerSection } from "./composer-section";
import { PostSummaryField } from "./post-summary-field";
import { CtaFields } from "./cta-fields";
import { ImagePicker } from "./image-picker";
import { IdeaTiles } from "./idea-tiles";
import { ctaNeedsUrl, isHttpsUrl } from "@/lib/posts/post-cta";
import { PublishFooter } from "./publish-footer";

interface PostComposerProps {
  locationId: string;
  businessName: string;
  /** The profile website, offered as the button link. */
  websiteUrl: string | null;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  onAiRemainingChange: (remaining: number) => void;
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
  onApplySuggestion: (suggestion: PendingSuggestionItem) => void;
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
  businessName,
  websiteUrl,
  aiWritesRemaining,
  aiWritesLimit,
  onAiRemainingChange,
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
  onApplySuggestion,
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
  const locale = useLocale();
  const [ideaLanguage, setIdeaLanguage] = useState<IdeaLanguage>(
    locale === "ar" ? "ar" : "en",
  );

  // A button that opens a link starts with the profile website; the owner may change it.
  const chooseCta = (type: string): void => {
    setCtaType(type);
    if (
      ctaNeedsUrl(type) &&
      ctaUrl.trim() === "" &&
      websiteUrl &&
      isHttpsUrl(websiteUrl)
    ) {
      setCtaUrl(websiteUrl);
    }
  };

  const handleUseIdea = (idea: ReadyPostIdea, text: string): void => {
    setSummary(text);
    setTopicType(idea.topicType);
    chooseCta(idea.cta);
    focusPostText();
  };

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
  const needsUrl = topicType !== "OFFER" && ctaNeedsUrl(ctaType);
  const isCtaInvalid = needsUrl && !isHttpsUrl(ctaUrl);
  const hasPostLimit = Number.isFinite(postsLimit);
  const postsLimitReached = hasPostLimit && postsRemaining <= 0;
  const canPublish =
    !isSummaryEmpty &&
    !isOverLimit &&
    !isCtaInvalid &&
    !isPublishing &&
    !postsLimitReached &&
    !validationError;

  return (
    <Card className="gap-0 pb-0">
      <CardContent className="space-y-7 px-7 pb-7 pt-1">
        <ComposerSection
          title={t("section_write")}
          icon={PenLine}
          tone="brand"
          first
        >
          <PostTypeFields
            topicType={topicType}
            onTopicTypeChange={setTopicType}
            eventData={eventData}
            onEventDataChange={setEventData}
            offerData={offerData}
            onOfferDataChange={setOfferData}
          />
          <PostSummaryField summary={summary} onSummaryChange={setSummary} />
        </ComposerSection>

        <ComposerSection
          title={t("section_ideas")}
          icon={Lightbulb}
          tone="warning"
        >
          <IdeaTiles
            suggestions={pendingSuggestions}
            language={ideaLanguage}
            businessName={businessName}
            onUseSuggestion={onApplySuggestion}
            onUseIdea={handleUseIdea}
          />
          <AiWriter
            locationId={locationId}
            summary={summary}
            topicType={topicType}
            onApplyText={setSummary}
            aiWritesRemaining={aiWritesRemaining}
            aiWritesLimit={aiWritesLimit}
            onTopicApplied={handleAiTopicApplied}
            onLanguageChange={setIdeaLanguage}
            onRemainingChange={onAiRemainingChange}
          />
        </ComposerSection>

        <ComposerSection
          title={t("section_photo")}
          icon={ImageIcon}
          tone="info"
        >
          <ImagePicker
            imageChoices={imageChoices}
            selectedImageUrl={selectedImageUrl}
            onSelectImage={setSelectedImageUrl}
          />
        </ComposerSection>

        {/* Call to action: not available for offers */}
        {topicType !== "OFFER" && (
          <ComposerSection
            title={t("section_button")}
            icon={MousePointerClick}
            tone="success"
          >
            <CtaFields
              ctaType={ctaType}
              onCtaTypeChange={chooseCta}
              ctaUrl={ctaUrl}
              onCtaUrlChange={setCtaUrl}
              needsUrl={needsUrl}
              showUrlError={isCtaInvalid && ctaUrl.trim() !== ""}
            />
          </ComposerSection>
        )}
      </CardContent>

      <PublishFooter
        canPublish={canPublish}
        isPublishing={isPublishing}
        postsLimitReached={postsLimitReached}
        postsLimit={postsLimit}
        validationError={validationError}
        onPublish={onPublish}
      />
    </Card>
  );
}
