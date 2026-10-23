"use client";

import type React from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "./star-rating";
import { ToneSelector } from "./tone-selector";
import type { Tone, ToneOption, ReviewGeneratorUiCopy } from "./types";

interface ReviewGeneratorInputFormProps {
  copy: ReviewGeneratorUiCopy;
  toneOptions: ToneOption[];
  locale: "en" | "ar";
  stars: number;
  hoveredStar: number;
  reviewText: string;
  businessName: string;
  tone: Tone;
  canGenerate: boolean;
  onStarsChange: (stars: number) => void;
  onHoverStar: (star: number) => void;
  onReviewTextChange: (text: string) => void;
  onBusinessNameChange: (name: string) => void;
  onToneChange: (tone: Tone) => void;
  onGenerate: () => void;
}

export function ReviewGeneratorInputForm({
  copy,
  toneOptions,
  locale,
  stars,
  hoveredStar,
  reviewText,
  businessName,
  tone,
  canGenerate,
  onStarsChange,
  onHoverStar,
  onReviewTextChange,
  onBusinessNameChange,
  onToneChange,
  onGenerate,
}: ReviewGeneratorInputFormProps): React.ReactElement {
  return (
    <Card size="compact" className="p-6 md:p-8 space-y-6">
      {/* Star Rating */}
      <StarRating
        stars={stars}
        hoveredStar={hoveredStar}
        label={copy.reviewRating}
        locale={locale}
        onStarsChange={onStarsChange}
        onHoverStar={onHoverStar}
      />

      {/* Review Text */}
      <div>
        <label
          htmlFor="review-text"
          className="block text-sm font-medium text-ui-8 mb-2"
        >
          {copy.reviewTextLabel}
        </label>
        <Textarea
          id="review-text"
          placeholder={copy.reviewTextPlaceholder}
          value={reviewText}
          onChange={(e) => onReviewTextChange(e.target.value)}
          rows={4}
          className="w-full resize-none text-ui-12"
        />
        {reviewText.length > 0 && reviewText.trim().length < 10 && (
          <p className="text-xs text-ui-6 mt-1">
            {copy.minCharactersError}
          </p>
        )}
      </div>

      {/* Business Name (optional) */}
      <div>
        <label
          htmlFor="biz-name"
          className="block text-sm font-medium text-ui-8 mb-2"
        >
          {copy.businessNameLabel}{" "}
          <span className="text-ui-6 font-normal">
            ({copy.optional})
          </span>
        </label>
        <Input
          id="biz-name"
          type="text"
          placeholder={copy.businessNamePlaceholder}
          value={businessName}
          onChange={(e) => onBusinessNameChange(e.target.value)}
          className="w-full text-ui-12"
        />
      </div>

      {/* Tone Selector */}
      <ToneSelector
        label={copy.responseTone}
        toneOptions={toneOptions}
        tone={tone}
        onToneChange={onToneChange}
      />

      {/* Generate Button */}
      <Button
        onClick={onGenerate}
        disabled={!canGenerate}
        size="lg"
        className="w-full h-12 bg-brand-500 hover:bg-brand-600 text-ui-12 font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <MessageSquare className="w-4 h-4 mr-2" />
        {copy.generateResponses}
      </Button>
    </Card>
  );
}
