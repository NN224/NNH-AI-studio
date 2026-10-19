"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/ui/star-rating";
import {
  CheckCircle2,
  X,
  Edit3,
  MessageCircle,
  FileText,
  Loader2,
  Calendar,
  Image as ImageIcon,
  Brain,
  RefreshCw,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { learnFromEdit } from "@/app/actions/ai-learning";
import {
  getLocationPhotos,
  updateSuggestedPostImage,
} from "@/app/actions/overview";
import type { ReviewDraftData, SuggestedPostData } from "@/app/data/overview";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// ==================== TYPES ====================

type DraftActionHandler = (draftId: string) => void | Promise<void>;
type DraftEditHandler = (
  draftId: string,
  newReply: string,
) => void | Promise<void>;
type PostActionHandler = (postId: string) => void | Promise<void>;
type PostRegenerateHandler = (postId: string, language: "en" | "ar") => void;

/** Suggested post with optional display fields (imageAlt, title) for UI */
type SuggestedPostDisplay = SuggestedPostData & {
  imageAlt?: string | null;
  title?: string | null;
};

interface ActionItemsProps {
  reviewDrafts: ReviewDraftData[];
  suggestedPosts: SuggestedPostDisplay[];
  locationId?: string;
  onApproveDraft?: DraftActionHandler;
  onRejectDraft?: DraftActionHandler;
  onEditDraft?: DraftEditHandler;
  onApprovePost?: PostActionHandler;
  onRejectPost?: PostActionHandler;
  onRegeneratePost?: PostRegenerateHandler;
}

// ==================== COMPONENTS ====================

/**
 * Review Draft Card
 */
function ReviewDraftCard({
  draft,
  onApprove,
  onReject,
  onEdit,
}: {
  draft: ReviewDraftData;
  onApprove?: DraftActionHandler;
  onReject?: DraftActionHandler;
  onEdit?: DraftEditHandler;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const tPlan = useTranslations("plan");
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(draft.draftReply);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const originalAiText = useMemo(
    (): string => draft.draftReply.trim(),
    [draft.draftReply],
  );

  const reviewerName = draft.review?.reviewerName ?? "";
  const hasReviewerName = reviewerName !== "";
  const reviewerInitial = hasReviewerName ? reviewerName.charAt(0) : "?";
  const displayReviewerName = hasReviewerName ? reviewerName : t("anonymous");
  const starRating = draft.review?.starRating ?? null;
  const hasStarRating = starRating !== null && starRating !== undefined;
  const commentText = draft.review?.comment ?? "";
  const hasComment = commentText.trim().length > 0;

  const confidence =
    draft.confidence !== null && draft.confidence !== ""
      ? Number.parseFloat(draft.confidence)
      : 0;
  const isHighConfidence = confidence >= 0.85;

  const handleApprove = (): void => {
    if (onApprove === undefined) return;
    startTransition(() => {
      void (async (): Promise<void> => {
        try {
          await Promise.resolve(onApprove(draft.id));
          toast.success(t("draft_approved"));
        } catch {
          toast.error(t("failed_to_approve"));
        }
      })();
    });
  };

  const handleReject = (): void => {
    if (onReject === undefined) return;
    startTransition(() => {
      void (async (): Promise<void> => {
        try {
          await Promise.resolve(onReject(draft.id));
          toast.success(t("draft_rejected"));
        } catch {
          toast.error(t("failed_to_reject"));
        }
      })();
    });
  };

  const handleSaveEdit = async (): Promise<void> => {
    if (onEdit === undefined) return;
    setIsLoading(true);
    try {
      await Promise.resolve(onEdit(draft.id, editedReply));
      const hasUserEdits = editedReply.trim() !== originalAiText;
      if (hasUserEdits) {
        const learnResult = await learnFromEdit({
          draftId: draft.id,
          originalText: originalAiText,
          editedText: editedReply.trim(),
          wasApproved: true,
        });
        const learnError = learnResult as {
          code?: string;
          used?: number;
          limit?: number;
        };
        if (
          !learnResult.success &&
          (learnError.code === "UPGRADE_REQUIRED" ||
            learnError.code === "QUOTA_EXCEEDED")
        ) {
          const isQuota = learnError.code === "QUOTA_EXCEEDED";
          toast.error(
            isQuota
              ? tPlan("quota_exceeded_title")
              : tPlan("upgrade_required_title"),
            {
              description: isQuota
                ? tPlan("quota_exceeded_desc", {
                    used: learnError.used ?? 0,
                    limit: learnError.limit ?? 0,
                  })
                : tPlan("upgrade_required_desc"),
              action: {
                label: tPlan("upgrade_cta"),
                onClick: () => {
                  router.push("/pricing");
                },
              },
            },
          );
        }
      }
      setIsEditing(false);
      toast.success(t("draft_updated"));
    } catch {
      toast.error(t("failed_to_update"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
      <div className="pb-1 relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback className="bg-zinc-800 text-zinc-400">
                {reviewerInitial}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-sm font-medium">
                {displayReviewerName}
              </CardTitle>
              {hasStarRating && (
                <StarRating rating={starRating ?? 0} size="sm" />
              )}
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-xs",
              isHighConfidence
                ? "border-green-500/30 text-green-400"
                : "border-amber-500/30 text-amber-400",
            )}
          >
            <Brain className="size-3 mr-1" />
            {Math.round(confidence * 100)}%
          </Badge>
        </div>
        {hasComment && (
          <CardDescription className="mt-2 text-zinc-400 italic">
            &ldquo;{commentText}&rdquo;
          </CardDescription>
        )}
      </div>
      <div className="space-y-3 relative z-10">
        {isEditing ? (
          <Textarea
            value={editedReply}
            onChange={(e) => setEditedReply(e.target.value)}
            className="min-h-[100px] bg-zinc-900/50 border-white/10 focus:border-brand/50"
          />
        ) : (
          <p className="text-sm text-zinc-300">{draft.draftReply}</p>
        )}
      </div>
      <Separator className="bg-white/5 relative z-10" />
      <div className="pt-1 flex flex-wrap gap-2 relative z-10">
        {isEditing ? (
          <>
            <Button
              size="sm"
              onClick={() => {
                void handleSaveEdit();
              }}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                t("save")
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsEditing(false);
                setEditedReply(draft.draftReply);
              }}
            >
              {t("cancel")}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              onClick={handleApprove}
              disabled={isPending || isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isPending || isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="size-4 mr-1" />
                  {t("approve")}
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setIsEditing(true);
              }}
              disabled={isPending || isLoading}
            >
              <Edit3 className="size-4 mr-1" />
              {t("edit")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleReject}
              disabled={isPending || isLoading}
              className="text-red-400 hover:text-red-300"
            >
              <X className="size-4 mr-1" />
              {t("reject")}
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Photo Picker Dialog
 */
function PhotoPickerDialog({
  locationId,
  currentImageUrl,
  onSelect,
}: {
  locationId: string;
  currentImageUrl: string | null;
  onSelect: (url: string | null) => void;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const [photos, setPhotos] = useState<
    { id: string; url: string; category: string | null }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const loadPhotos = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await getLocationPhotos({ locationId });

      if (result.success && result.data && Array.isArray(result.data.data)) {
        setPhotos(result.data.data);
      } else {
        toast.error(t("failed_to_load_photos") || "Failed to load photos");
      }
    } catch {
      toast.error(t("failed_to_load_photos") || "Failed to load photos");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (url: string): void => {
    onSelect(url);
    setIsOpen(false);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          void loadPhotos();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-xs gap-1.5">
          <RefreshCw className="size-3" />
          {(currentImageUrl ?? "") !== ""
            ? (t("change_photo") ?? "") !== ""
              ? t("change_photo")
              : "Change Photo"
            : (t("add_photo") ?? "") !== ""
              ? t("add_photo")
              : "Add Photo"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            {(t("pick_photo") ?? "") !== "" ? t("pick_photo") : "Pick a Photo"}
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-zinc-500" />
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center py-8 text-sm text-zinc-500">
            {(t("no_photos_available") ?? "") !== ""
              ? t("no_photos_available")
              : "No photos available for this location"}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-8 max-h-[700px] overflow-y-auto p-6">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => handleSelect(photo.url)}
                className={cn(
                  "relative h-48 w-full rounded-xl overflow-hidden bg-zinc-800 border-3 transition-all hover:opacity-95 hover:scale-[1.03] shadow-xl",
                  currentImageUrl === photo.url
                    ? "border-brand ring-4 ring-brand/30"
                    : "border-zinc-700 hover:border-brand/50",
                )}
              >
                <Image
                  src={photo.url}
                  alt={photo.category ?? "Business photo"}
                  fill
                  className="object-cover object-center"
                  sizes="50vw"
                />
                {(photo.category ?? "") !== "" && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-8 pb-3">
                    <span className="block text-white text-sm font-medium px-4">
                      {(photo.category ?? "").replace("_", " ")}
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
        {(currentImageUrl ?? "") !== "" && (
          <Button
            variant="ghost"
            size="sm"
            className="text-red-400 hover:text-red-300 w-full"
            onClick={() => {
              onSelect(null);
              setIsOpen(false);
            }}
          >
            <Trash2 className="size-3 mr-1.5" />
            {t("remove_photo") || "Remove Photo"}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Suggested Post Card
 */
function SuggestedPostCard({
  post,
  locationId,
  onApprove,
  onReject,
  onRegenerate,
}: {
  post: SuggestedPostDisplay;
  locationId?: string;
  onApprove?: PostActionHandler;
  onReject?: PostActionHandler;
  onRegenerate?: PostRegenerateHandler;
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
        toast.error(t("failed_to_update") || "Failed to update");
      }
    } catch {
      setCurrentImageUrl(post.imageUrl ?? null);
      toast.error(t("failed_to_update") || "Failed to update");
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
      toast.success(t("text_copied") || "Text copied to clipboard!");
    } catch {
      toast.error(t("copy_failed") || "Failed to copy text");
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
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
      <div className="pb-1 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-blue-400" />
            <CardTitle className="text-sm font-medium">
              {displayTopic}
            </CardTitle>
          </div>
          {hasScheduledFor && (
            <Badge variant="outline" className="text-xs">
              <Calendar className="size-3 mr-1" />
              {format(new Date(scheduledFor), "MMM d")}
            </Badge>
          )}
        </div>
      </div>
      <div className="space-y-3 relative z-10">
        <p
          className="text-sm text-zinc-300"
          dir={postLanguage === "ar" ? "rtl" : "ltr"}
        >
          {currentContent}
        </p>

        {/* Photo Section */}
        {hasImageUrl && (
          <div className="relative aspect-video rounded-lg overflow-hidden bg-zinc-800 group">
            <Image
              src={currentImageUrl!}
              alt={imageAltText}
              fill
              className="object-cover"
            />
            {/* Change photo overlay */}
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
          <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/50 border border-orange-500">
            <ImageIcon className="size-4 text-zinc-500 shrink-0" />
            <span className="text-xs text-zinc-500 flex-1">
              {hasImagePrompt
                ? imagePrompt
                : t("no_photo_selected") || "No photo selected"}
            </span>
            <PhotoPickerDialog
              locationId={locationId}
              currentImageUrl={currentImageUrl}
              onSelect={(url) => {
                void handlePhotoChange(url);
              }}
            />
          </div>
        )}

        {/* Fallback for mock/preview (no locationId) */}
        {!hasImageUrl && locationId === undefined && hasImagePrompt && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/50 border border-orange-500">
            <ImageIcon className="size-4 text-zinc-500" />
            <span className="text-xs text-zinc-500">{imagePrompt}</span>
          </div>
        )}
      </div>
      <Separator className="bg-white/5 relative z-10" />

      {/* Language & Regenerate Controls */}
      {onRegenerate !== undefined && (
        <div className="flex items-center gap-2 relative z-10">
          <div className="flex items-center gap-1 rounded-lg border border-orange-500 p-0.5">
            <Button
              size="sm"
              variant={postLanguage === "en" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setPostLanguage("en")}
              disabled={isRegenerating}
            >
              EN
            </Button>
            <Button
              size="sm"
              variant={postLanguage === "ar" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                setPostLanguage("ar");
              }}
              disabled={isRegenerating}
            >
              AR
            </Button>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1"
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

      <div className="pt-1 flex flex-wrap gap-2 relative z-10">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void handleCopy(currentContent);
          }}
          disabled={isLoading}
          className="border-white/10 hover:bg-white/5"
          aria-label={t("copy_text") || "Copy text"}
        >
          <Copy className="size-4 mr-1" />
          {t("copy_text") || "Copy text"}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            void handleApprove();
          }}
          disabled={isLoading}
          className="bg-green-600 hover:bg-green-700"
          aria-label={t("mark_as_posted") || "Mark as posted"}
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              <Check className="size-4 mr-1" />
              {t("mark_as_posted") || "Mark as posted"}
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
          className="text-red-400 hover:text-red-300"
        >
          <X className="size-4 mr-1" />
          {t("reject")}
        </Button>
      </div>
    </motion.div>
  );
}

// ==================== MAIN COMPONENT ====================

/**
 * ActionItems Component
 * Displays pending review drafts and suggested posts for approval
 */
export function ActionItems({
  reviewDrafts,
  suggestedPosts,
  locationId,
  onApproveDraft,
  onRejectDraft,
  onEditDraft,
  onApprovePost,
  onRejectPost,
  onRegeneratePost,
}: ActionItemsProps): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const hasDrafts = reviewDrafts.length > 0;
  const hasPosts = suggestedPosts.length > 0;
  const hasAnyItems = hasDrafts || hasPosts;

  if (!hasAnyItems) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="size-20 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
          <CheckCircle2 className="size-10 text-green-500" />
        </div>
        <h3 className="text-xl font-semibold mb-2">
          {t("no_pending_actions")}
        </h3>
        <p className="text-sm text-muted-foreground max-w-md">
          {t("all_caught_up_desc")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Review Drafts Section */}
      {hasDrafts && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <MessageCircle className="size-5 text-blue-500" />
            <h3 className="text-lg font-semibold">
              {t("review_drafts")} ({reviewDrafts.length})
            </h3>
          </div>
          <div className="grid gap-4">
            {/* Key includes status to re-initialize component state when draft is edited */}
            {reviewDrafts.map((draft) => (
              <ReviewDraftCard
                key={`${draft.id}-${draft.status}`}
                draft={draft}
                onApprove={onApproveDraft}
                onReject={onRejectDraft}
                onEdit={onEditDraft}
              />
            ))}
          </div>
        </div>
      )}

      {/* Suggested Posts Section */}
      {hasPosts && (
        <div className="grid gap-4">
          {suggestedPosts.map((post) => (
            <SuggestedPostCard
              key={post.id}
              post={post}
              locationId={locationId}
              onApprove={onApprovePost}
              onReject={onRejectPost}
              onRegenerate={onRegeneratePost}
            />
          ))}
        </div>
      )}
    </div>
  );
}
