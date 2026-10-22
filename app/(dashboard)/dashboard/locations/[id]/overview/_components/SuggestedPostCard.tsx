"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { CardTitle } from "@/components/ui/card";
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
  Trash2,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  getLocationPhotos,
  updateSuggestedPostImage,
} from "@/app/actions/overview";
import type { SuggestedPostData } from "@/app/data/overview";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type PostActionHandler = (postId: string) => void | Promise<void>;
export type PostRegenerateHandler = (
  postId: string,
  language: "en" | "ar",
) => void;

export type SuggestedPostDisplay = SuggestedPostData & {
  imageAlt?: string | null;
  title?: string | null;
};

/**
 * Photo Picker Dialog
 */
export function PhotoPickerDialog({
  locationId,
  currentImageUrl,
  onSelect,
}: {
  locationId: string;
  currentImageUrl: string | null;
  onSelect: (url: string | null) => void;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const tCommon = useTranslations("common");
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
        toast.error(t("failed_to_load_photos"));
      }
    } catch {
      toast.error(t("failed_to_load_photos"));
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
          {(currentImageUrl ?? "") !== "" ? t("change_photo") : t("add_photo")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{t("pick_photo")}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-zinc-500" />
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-sm text-zinc-500">{t("no_photos_available")}</p>
            <Button asChild size="sm" variant="outline" className="text-xs">
              <Link href={`/dashboard/locations/${locationId}/media`}>
                {t("upload_photos")}
              </Link>
            </Button>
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
                  alt={photo.category ?? tCommon("business_photo_alt")}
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
            {t("remove_photo")}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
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
          <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/50 border border-border">
            <ImageIcon className="size-4 text-zinc-500 shrink-0" />
            <span className="text-xs text-zinc-500 flex-1">
              {hasImagePrompt ? imagePrompt : t("no_photo_selected")}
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

        {/* Fallback for preview without locationId */}
        {!hasImageUrl && locationId === undefined && hasImagePrompt && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/50 border border-border">
            <ImageIcon className="size-4 text-zinc-500" />
            <span className="text-xs text-zinc-500">{imagePrompt}</span>
          </div>
        )}
      </div>

      <Separator className="bg-white/5 relative z-10" />

      {/* Language & Regenerate Controls */}
      {canRegenerate && onRegenerate !== undefined && (
        <div className="flex items-center gap-2 relative z-10">
          <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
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
        {locationId !== undefined && (
          <Button
            size="sm"
            asChild
            className="bg-brand hover:bg-brand/90 text-zinc-950"
          >
            <Link
              href={`/dashboard/locations/${locationId}/posts?suggestion=${post.id}`}
            >
              <ExternalLink className="size-4 mr-1.5" />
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
          className="border-white/10 hover:bg-white/5"
          aria-label={t("copy_text")}
        >
          <Copy className="size-4 mr-1" />
          {t("copy_text")}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            void handleApprove();
          }}
          disabled={isLoading}
          className="bg-green-600 hover:bg-green-700"
          aria-label={t("mark_as_posted")}
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              <Check className="size-4 mr-1" />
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
          className="text-red-400 hover:text-red-300"
        >
          <X className="size-4 mr-1" />
          {t("reject")}
        </Button>
      </div>
    </motion.div>
  );
}
