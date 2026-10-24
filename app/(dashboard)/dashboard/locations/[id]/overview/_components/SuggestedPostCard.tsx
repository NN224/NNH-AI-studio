"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  X,
  FileText,
  Loader2,
  Calendar,
  Image as ImageIcon,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { updateSuggestedPostImage } from "@/app/actions/overview";
import type { SuggestedPostData } from "@/app/data/overview";
import { PhotoPickerDialog } from "./photo-picker-dialog";

export type PostActionHandler = (postId: string) => void | Promise<void>;
export type PostRegenerateHandler = (
  postId: string,
  language: "en" | "ar",
) => void;

type SuggestedPostDisplay = SuggestedPostData & {
  imageAlt?: string | null;
  title?: string | null;
};

/**
 * Suggested Post Card
 */
export function SuggestedPostCard({
  post,
  locationId,
  onApprove,
  onReject,
  onRegenerate,
  canRegenerate = true,
}: {
  post: SuggestedPostDisplay;
  locationId?: string;
  onApprove?: PostActionHandler;
  onReject?: PostActionHandler;
  onRegenerate?: PostRegenerateHandler;
  canRegenerate?: boolean;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [postLanguage, setPostLanguage] = useState<"en" | "ar">("en");
  const [currentContent, setCurrentContent] = useState(post.content);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(
    post.imageUrl ?? null,
  );

  const topicType = post.topicType ?? "";
  const hasTopicType = topicType !== "";
  const displayTopic = hasTopicType ? topicType : t("suggested_post");
  const scheduledFor = post.scheduledFor ?? "";
  const hasScheduledFor = scheduledFor !== "";
  const hasImageUrl = currentImageUrl !== null && currentImageUrl !== "";
  const imagePrompt = post.imagePrompt ?? "";
  const hasImagePrompt = imagePrompt !== "";
  const imageAlt = post.imageAlt ?? "";
  const title = post.title ?? "";
  const altContext = title !== "" ? title : hasTopicType ? topicType : "post";
  const imageAltText = imageAlt !== "" ? imageAlt : `Image for ${altContext}`;

  const handlePhotoChange = async (url: string | null): Promise<void> => {
    if (locationId === undefined) return;
    setCurrentImageUrl(url);
    try {
      const result = await updateSuggestedPostImage({
        postId: post.id,
        imageUrl: url,
      });
      if (!result.success) {
        setCurrentImageUrl(post.imageUrl ?? null);
        toast.error(t("failed_to_update"));
      }
    } catch {
      setCurrentImageUrl(post.imageUrl ?? null);
      toast.error(t("failed_to_update"));
    }
  };

  const handleApprove = async (): Promise<void> => {
    if (onApprove === undefined) return;
    setIsLoading(true);
    try {
      await Promise.resolve(onApprove(post.id));
      toast.success(t("post_approved"));
    } catch {
      toast.error(t("failed_to_approve_post"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async (): Promise<void> => {
    if (onReject === undefined) return;
    setIsLoading(true);
    try {
      await Promise.resolve(onReject(post.id));
      toast.success(t("post_rejected"));
    } catch {
      toast.error(t("failed_to_reject_post"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (content: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(t("text_copied"));
    } catch {
      toast.error(t("copy_failed"));
    }
  };

  const handleRegenerate = async (lang: "en" | "ar"): Promise<void> => {
    if (onRegenerate === undefined) return;
    setIsRegenerating(true);
    try {
      await Promise.resolve(onRegenerate(post.id, lang));
      toast.success(t("post_regenerated"));
    } catch {
      toast.error(t("failed_to_regenerate_post"));
    } finally {
      setIsRegenerating(false);
    }
  };

  // Keep content in sync with prop updates (after regeneration)
  useEffect(() => {
    if (!isRegenerating) {
      setCurrentContent(post.content);
    }
  }, [post.content, isRegenerating]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card size="compact" className="gap-3">
        <div className="pb-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-info" />
              <CardTitle className="text-sm font-medium">
                {displayTopic}
              </CardTitle>
            </div>
            {hasScheduledFor && (
              <Badge variant="outline" className="text-xs">
                <Calendar className="size-3" />
                {format(new Date(scheduledFor), "MMM d")}
              </Badge>
            )}
          </div>
        </div>
        <div className="space-y-3">
          <p
            className="text-sm text-ui-8"
            dir={postLanguage === "ar" ? "rtl" : "ltr"}
          >
            {currentContent}
          </p>

          {/* Photo Section */}
          {hasImageUrl && (
            <div className="relative aspect-video rounded-lg overflow-hidden bg-ui-3 group">
              <Image
                src={currentImageUrl!}
                alt={imageAltText}
                fill
                className="object-cover"
              />
              {locationId !== undefined && (
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <PhotoPickerDialog
                    locationId={locationId}
                    currentImageUrl={currentImageUrl}
                    onSelect={(url) => {
                      void handlePhotoChange(url);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* No photo yet — show add button */}
          {!hasImageUrl && locationId !== undefined && (
            <Card size="compact" className="flex-row items-center gap-2 p-3">
              <ImageIcon className="size-4 text-ui-6 shrink-0" />
              <span className="text-xs text-ui-6 flex-1">
                {hasImagePrompt ? imagePrompt : t("no_photo_selected")}
              </span>
              <PhotoPickerDialog
                locationId={locationId}
                currentImageUrl={currentImageUrl}
                onSelect={(url) => {
                  void handlePhotoChange(url);
                }}
              />
            </Card>
          )}

          {/* Fallback for preview without locationId */}
          {!hasImageUrl && locationId === undefined && hasImagePrompt && (
            <Card size="compact" className="flex-row items-center gap-2 p-3">
              <ImageIcon className="size-4 text-ui-6" />
              <span className="text-xs text-ui-6">{imagePrompt}</span>
            </Card>
          )}
        </div>

        <Separator />

        {/* Language & Regenerate Controls */}
        {canRegenerate && onRegenerate !== undefined && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Language toggle: outline with aria-pressed, no wrapper box */}
            <Button
              size="xs"
              variant="outline"
              aria-pressed={postLanguage === "en"}
              onClick={() => setPostLanguage("en")}
              disabled={isRegenerating}
            >
              EN
            </Button>
            <Button
              size="xs"
              variant="outline"
              aria-pressed={postLanguage === "ar"}
              onClick={() => {
                setPostLanguage("ar");
              }}
              disabled={isRegenerating}
            >
              AR
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                void handleRegenerate(postLanguage);
              }}
              disabled={isRegenerating || isLoading}
            >
              {isRegenerating ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <RefreshCw className="size-3" />
              )}
              {t("regenerate")}
            </Button>
          </div>
        )}

        <div className="pt-1 flex flex-wrap gap-2">
          {locationId !== undefined && (
            <Button size="sm" asChild variant="outline">
              <Link
                href={`/dashboard/locations/${locationId}/posts?suggestion=${post.id}`}
              >
                <ExternalLink className="size-4" />
                {t("open_in_posts")}
              </Link>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void handleCopy(currentContent);
            }}
            disabled={isLoading}
            aria-label={t("copy_text")}
          >
            <Copy className="size-4" />
            {t("copy_text")}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              void handleApprove();
            }}
            disabled={isLoading}
            variant="outline"
            aria-label={t("mark_as_posted")}
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <>
                <Check className="size-4" />
                {t("mark_as_posted")}
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              void handleReject();
            }}
            disabled={isLoading}
            className="text-danger hover:text-danger"
          >
            <X className="size-4" />
            {t("reject")}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
