"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Loader2, FileText, Edit3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PostPreviewCardProps {
  locationId: string;
  content: string;
  callToAction?: "BOOK" | "ORDER" | "LEARN_MORE" | "SIGN_UP" | "CALL";
  onPublish?: (
    locationId: string,
    content: string,
    callToAction?: string,
  ) => Promise<void>;
}

/**
 * Generative UI component for previewing and publishing Google Business posts
 * Shows the post content with edit and publish controls
 */
export function PostPreviewCard({
  locationId,
  content: initialContent,
  callToAction,
  onPublish,
}: PostPreviewCardProps) {
  const t = useTranslations("agent");
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(initialContent);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  const handlePublish = async () => {
    if (!onPublish) {
      toast.error(t("error_publish_not_configured"));
      return;
    }

    setIsPublishing(true);
    try {
      await onPublish(locationId, content, callToAction);
      setIsPublished(true);
      setIsEditing(false);
      toast.success(t("post_published_success"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("error_publish_post"),
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const ctaLabels: Record<string, string> = {
    BOOK: t("cta_book_now"),
    ORDER: t("cta_order_now"),
    LEARN_MORE: t("cta_learn_more"),
    SIGN_UP: t("cta_sign_up"),
    CALL: t("cta_call_now"),
  };

  return (
    <Card
      className={cn(
        "p-4 border-[#FF8C00]/30 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50",
        isPublished &&
          "border-green-500/30 bg-gradient-to-br from-green-950/20 to-zinc-900/50",
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="size-8 rounded-lg bg-[#FF8C00]/20 flex items-center justify-center">
          <FileText className="size-4 text-[#FF8C00]" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            {t("google_business_post")}
            {isPublished && <CheckCircle2 className="size-4 text-green-400" />}
          </h4>
          {callToAction && (
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 mt-0.5 border-[#FF8C00]/40 text-[#FF8C00]"
            >
              {ctaLabels[callToAction] || callToAction}
            </Badge>
          )}
        </div>
      </div>

      {/* Post Content */}
      <div className="mb-4">
        {isEditing ? (
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[120px] bg-zinc-900/50 border-white/10 text-gray-300 focus:border-[#FF8C00]/50"
            placeholder={t("write_post_placeholder")}
            maxLength={1500}
          />
        ) : (
          <div className="p-3 rounded-lg bg-zinc-900/50 border border-white/5">
            <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
              {content}
            </p>
          </div>
        )}
        {isEditing && (
          <p className="text-xs text-gray-500 mt-1 text-right">
            {t("characters_count", { count: content.length, max: 1500 })}
          </p>
        )}
      </div>

      {/* Actions */}
      {!isPublished && (
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button
                onClick={() => setIsEditing(false)}
                variant="outline"
                size="sm"
                className="flex-1 border-white/10 text-gray-400 hover:text-white hover:bg-white/5"
              >
                {t("cancel")}
              </Button>
              <Button
                onClick={handlePublish}
                disabled={isPublishing || !content.trim()}
                className="flex-1 bg-[#FF8C00] hover:bg-[#FF6B00] text-white gap-2"
                size="sm"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t("publishing")}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    {t("publish_now")}
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={() => setIsEditing(true)}
                variant="outline"
                size="sm"
                className="flex-1 border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-2"
              >
                <Edit3 className="size-4" />
                {t("edit")}
              </Button>
              <Button
                onClick={handlePublish}
                disabled={isPublishing}
                className="flex-1 bg-[#FF8C00] hover:bg-[#FF6B00] text-white gap-2"
                size="sm"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t("publishing")}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    {t("approve_and_publish")}
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      )}

      {isPublished && (
        <div className="flex items-center gap-2 text-green-400 text-sm">
          <CheckCircle2 className="size-4" />
          <span>{t("post_published_to_gbp")}</span>
        </div>
      )}
    </Card>
  );
}
