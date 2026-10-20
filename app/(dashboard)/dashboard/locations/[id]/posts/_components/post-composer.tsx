"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  Image as ImageIcon,
  Link as LinkIcon,
  X,
  Loader2,
  Phone,
  Send,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  CustomSelectContent as SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import type { PostImageChoice, PendingSuggestionItem } from "@/app/data/posts";
import type { PostAiTopic } from "@/lib/posts/post-ai-helpers";
import { AiWriter } from "./ai-writer";
import {
  PostTypeFields,
  type TopicType,
  type PostEventState,
  type PostOfferState,
  isEndBeforeStart,
} from "./post-type-fields";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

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
  const [imageTab, setImageTab] = useState<"library" | "url">("library");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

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

  const charCount = summary.length;
  const isOverLimit = charCount > 1500;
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

  const handleCustomUrlApply = (): void => {
    const trimmed = customImageUrl.trim();
    if (trimmed.length > 0) {
      setSelectedImageUrl(trimmed);
      setCustomImageUrl("");
    }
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
        {pendingSuggestions.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-500/90">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("suggestions_title")}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {pendingSuggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onClick={() => handleApplySuggestion(suggestion)}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/5 px-3 py-1 text-xs text-muted-foreground transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-foreground"
                >
                  <span className="max-w-[240px] truncate sm:max-w-xs text-start">
                    {suggestion.content}
                  </span>
                  <span className="shrink-0 font-medium text-amber-500 group-hover:underline">
                    • {t("use_this_text")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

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
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="post-summary" className="text-sm font-medium">
              {t("summary_label")}
            </Label>
            <span
              className={`text-xs ${
                isOverLimit
                  ? "font-semibold text-destructive"
                  : "text-muted-foreground"
              }`}
            >
              {t("characters_count", { current: charCount, max: 1500 })}
            </span>
          </div>
          <Textarea
            id="post-summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={t("summary_placeholder")}
            rows={4}
            maxLength={1500}
            className="resize-none focus-visible:ring-1"
          />
        </div>

        {/* Call To Action Settings - Hidden for OFFER posts */}
        {topicType !== "OFFER" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cta-type" className="text-sm font-medium">
                {t("button_type_label")}
              </Label>
              <Select value={ctaType} onValueChange={setCtaType}>
                <SelectTrigger id="cta-type" className="w-full">
                  <SelectValue placeholder={t("button_type_none")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">{t("button_type_none")}</SelectItem>
                  <SelectItem value="BOOK">{t("button_type_book")}</SelectItem>
                  <SelectItem value="ORDER">{t("button_type_order")}</SelectItem>
                  <SelectItem value="SHOP">{t("button_type_shop")}</SelectItem>
                  <SelectItem value="LEARN_MORE">
                    {t("button_type_learn_more")}
                  </SelectItem>
                  <SelectItem value="SIGN_UP">
                    {t("button_type_sign_up")}
                  </SelectItem>
                  <SelectItem value="CALL">{t("button_type_call")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {needsUrl && (
              <div className="space-y-1.5">
                <Label htmlFor="cta-url" className="text-sm font-medium">
                  {t("button_url_label")}
                </Label>
                <Input
                  id="cta-url"
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder={t("button_url_placeholder")}
                  className="w-full"
                />
              </div>
            )}

            {ctaType === "CALL" && (
              <div className="flex items-center gap-2 rounded-md border border-border/40 bg-muted/30 px-3 py-2 text-xs text-muted-foreground sm:col-span-1">
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                <span>{t("button_url_call_note")}</span>
              </div>
            )}
          </div>
        )}

        {/* Image Selection Section */}
        <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-3.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium flex items-center gap-1.5">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              {t("image_section_title")}
            </Label>
            {selectedImageUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedImageUrl(null)}
                className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
              >
                <X className="me-1 h-3.5 w-3.5" />
                {t("remove_image")}
              </Button>
            )}
          </div>

          {selectedImageUrl ? (
            <div className="relative aspect-video max-w-xs overflow-hidden rounded-md border border-border/60 bg-background/50">
              <Image
                unoptimized={!isProxiedImageHost(selectedImageUrl)}
                src={selectedImageUrl}
                alt={t("image_preview")}
                fill
                sizes="(max-width: 640px) 100vw, 320px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={imageTab === "library" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setImageTab("library")}
                  className="h-7 text-xs"
                >
                  <ImageIcon className="me-1.5 h-3.5 w-3.5" />
                  {t("image_from_library")}
                </Button>
                <Button
                  type="button"
                  variant={imageTab === "url" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setImageTab("url")}
                  className="h-7 text-xs"
                >
                  <LinkIcon className="me-1.5 h-3.5 w-3.5" />
                  {t("image_from_url")}
                </Button>
              </div>

              {imageTab === "library" ? (
                imageChoices.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 max-h-36 overflow-y-auto rounded-md border border-border/40 p-1.5">
                    {imageChoices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => setSelectedImageUrl(choice.googleUrl)}
                        className="group relative aspect-square overflow-hidden rounded border border-border/40 transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <Image
                          src={choice.googleUrl}
                          alt={choice.description ?? t("image_alt")}
                          fill
                          sizes="64px"
                          className="object-cover transition group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-2">
                    {t("no_library_photos")}
                  </p>
                )
              ) : (
                <div className="flex gap-2">
                  <Input
                    type="url"
                    placeholder={t("image_url_placeholder")}
                    value={customImageUrl}
                    onChange={(e) => setCustomImageUrl(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCustomUrlApply}
                    disabled={customImageUrl.trim().length === 0}
                    className="h-8 text-xs shrink-0"
                  >
                    {t("apply_url")}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Publish Action with Confirm Dialog */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          {hasPostLimit ? (
            <p
              className={cn(
                "me-auto text-xs",
                postsLimitReached ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {postsLimitReached
                ? t("posts_limit_reached", { limit: postsLimit })
                : t("posts_left", { remaining: postsRemaining, limit: postsLimit })}
            </p>
          ) : null}
          <AlertDialog
            open={showConfirmDialog}
            onOpenChange={setShowConfirmDialog}
          >
            <AlertDialogTrigger asChild>
              <Button disabled={!canPublish} className="min-w-[140px]">
                {isPublishing ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t("publishing")}
                  </>
                ) : (
                  <>
                    <Send className="me-2 h-4 w-4" />
                    {t("publish_button")}
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("confirm_publish_title")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("confirm_publish_description")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setShowConfirmDialog(false);
                    void onPublish();
                  }}
                >
                  {t("confirm_publish_action")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
