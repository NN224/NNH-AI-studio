"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  Loader2,
  FileText,
  Edit3,
  Lock,
  Sparkles,
  Copy,
  Image as ImageIcon,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toast } from "sonner";
import { useUserPlan } from "@/hooks/use-user-plan";
import { UpgradeModal } from "@/components/shared/upgrade-modal";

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
}: PostPreviewCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(initialContent);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isQueued, setIsQueued] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // 🔒 FREEMIUM: Check user's plan
  const { features } = useUserPlan();
  const canUseAI = features.ai;

  const handlePublish = async (): Promise<void> => {
    // 🔒 FREEMIUM GATE: Block free users from auto-publishing
    if (!canUseAI) {
      setShowUpgradeModal(true);
      return;
    }

    if (!onPublish) {
      toast.error(t("error_publish_not_configured"));
      return;
    }

    setIsPublishing(true);
    try {
      await onPublish(locationId, content, callToAction);
      setIsQueued(true);
      setIsEditing(false);
      toast.success(t("post_publish_started"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("error_publish_post"),
      );
    } finally {
      setIsPublishing(false);
    }
  };

  // 📋 Allow copying text (even for free users)
  const handleCopy = async (): Promise<void> => {
    const copiedSuccessfully = await copyTextToClipboard(content);

    if (!copiedSuccessfully) {
      toast.error(t("copy_failed_to_clipboard"));
      return;
    }

    toast.success(t("post_copied_to_clipboard"), {
      description: canUseAI ? "" : t("upgrade_to_publish_automatically"),
      icon: canUseAI ? "✅" : "🔒",
    });
  };

  const ctaLabels: Record<string, string> = {
    BOOK: t("cta_book_now"),
    ORDER: t("cta_order_now"),
    LEARN_MORE: t("cta_learn_more"),
    SIGN_UP: t("cta_sign_up"),
    CALL: t("cta_call_now"),
  };

  const handleReject = (): void => {
    setIsRejected(true);
    toast(t("action_rejected"));
  };

  if (isRejected) {
    return <></>;
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "p-4 border border-brand/30 bg-zinc-950/40 backdrop-blur-xl rounded-xl shadow-xl transition-all duration-500",
          isQueued && "border-green-500/30 bg-green-950/20",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <FileText className="size-4 text-brand" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              {t("google_business_post")}
              {isQueued && <CheckCircle2 className="size-4 text-green-400" />}
            </h4>
            {callToAction && (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 mt-0.5 border-brand/40 text-brand"
              >
                {ctaLabels[callToAction] || callToAction}
              </Badge>
            )}
          </div>
        </div>

        {/* Post Content */}
        <div className="mb-4 relative">
          {isEditing && canUseAI ? (
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[120px] bg-zinc-900/50 border-white/10 text-gray-300 focus:border-brand/50"
              placeholder={t("write_post_placeholder")}
              maxLength={1500}
            />
          ) : (
            <div
              className={cn(
                "p-3 rounded-lg bg-zinc-900/50 border border-white/5 relative",
                !canUseAI && "blur-sm select-none pointer-events-none",
              )}
            >
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                {content}
              </p>
            </div>
          )}

          {/* 🔒 Blur Overlay for Free Users */}
          {!canUseAI && !isEditing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px] rounded-lg">
              <div className="text-center">
                <Lock className="size-6 text-brand mx-auto mb-2" />
                <p className="text-xs font-semibold text-white">
                  {t("upgrade_to_unlock")}
                </p>
              </div>
            </div>
          )}

          {isEditing && (
            <p className="text-xs text-gray-500 mt-1 text-right">
              {t("characters_count", { count: content.length, max: 1500 })}
            </p>
          )}
        </div>

        {/* Actions */}
        {!isQueued && (
          <div className="flex items-center gap-2">
            {/* 📋 Copy Button (Always Available) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCopy()}
              className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
              aria-label={t("copy_message")}
            >
              <Copy className="size-4" />
              {t("copy_message")}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleReject}
              disabled={isPublishing}
              className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-1"
            >
              <XCircle className="size-4" />
              {t("reject")}
            </Button>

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
                  onClick={() => void handlePublish()}
                  disabled={isPublishing || !content.trim()}
                  className={cn(
                    "flex-1 bg-brand hover:bg-brand-hover text-white gap-2",
                    !canUseAI && "relative",
                  )}
                  size="sm"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t("publishing")}
                    </>
                  ) : (
                    <>
                      {!canUseAI && <Lock className="size-4" />}
                      {canUseAI && <CheckCircle2 className="size-4" />}
                      {t("publish_now")}
                      {!canUseAI && (
                        <Sparkles className="size-3 ml-1 text-yellow-400" />
                      )}
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={() =>
                    canUseAI ? setIsEditing(true) : setShowUpgradeModal(true)
                  }
                  variant="outline"
                  size="sm"
                  className="flex-1 border-white/10 text-gray-400 hover:text-white hover:bg-white/5 gap-2"
                >
                  {!canUseAI && <Lock className="size-4" />}
                  <Edit3 className="size-4" />
                  {t("edit")}
                </Button>
                <Button
                  onClick={() => void handlePublish()}
                  disabled={isPublishing}
                  className={cn(
                    "flex-1 bg-brand hover:bg-brand-hover text-white gap-2",
                    !canUseAI && "relative",
                  )}
                  size="sm"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t("publishing")}
                    </>
                  ) : (
                    <>
                      {!canUseAI && <Lock className="size-4" />}
                      {canUseAI && <CheckCircle2 className="size-4" />}
                      {t("approve_and_publish")}
                      {!canUseAI && (
                        <Sparkles className="size-3 ml-1 text-yellow-400" />
                      )}
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        )}

        {isQueued && (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle2 className="size-4" />
            <span>{t("post_publish_processing")}</span>
          </div>
        )}
      </motion.div>

      {/* 🔒 Upgrade Modal */}
      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName={t("feature_post_publishing_title")}
        featureDescription={t("feature_post_publishing_desc")}
        recommendedPlan="starter"
        previewContent={
          <div className="space-y-3">
            <div className="relative">
              <div className="p-4 rounded-lg bg-zinc-900/50 border border-white/5 blur-sm">
                <p className="text-sm text-gray-300 leading-relaxed">
                  {content}
                </p>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <ImageIcon className="size-8 text-brand/50" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Sparkles className="size-3 text-brand" />
              <span>{t("feature_post_images_teaser")}</span>
            </div>
          </div>
        }
      />
    </>
  );
}
