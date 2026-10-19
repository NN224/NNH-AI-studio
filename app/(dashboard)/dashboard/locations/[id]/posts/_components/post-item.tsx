"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink, Trash2, Loader2, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import type { LocationPostDisplayItem } from "@/app/data/posts";

interface PostItemProps {
  post: LocationPostDisplayItem;
  onDelete: (postId: string) => Promise<void>;
  isDeleting: boolean;
}

export function PostItem({
  post,
  onDelete,
  isDeleting,
}: PostItemProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const getStatusBadge = (
    state: LocationPostDisplayItem["state"],
  ): React.JSX.Element => {
    switch (state) {
      case "LIVE":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[11px]"
          >
            {t("status_live")}
          </Badge>
        );
      case "PROCESSING":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-500 text-[11px]"
          >
            {t("status_processing")}
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge
            variant="outline"
            className="border-destructive/30 bg-destructive/10 text-destructive text-[11px]"
          >
            {t("status_rejected")}
          </Badge>
        );
      case "SCHEDULED":
        return (
          <Badge
            variant="outline"
            className="border-purple-500/30 bg-purple-500/10 text-purple-400 text-[11px]"
          >
            {t("status_scheduled")}
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge
            variant="outline"
            className="border-muted bg-muted/40 text-muted-foreground text-[11px]"
          >
            {t("status_expired")}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[11px]">
            {state}
          </Badge>
        );
    }
  };

  const formattedDate = new Date(
    post.publishedAt ?? post.createdAt,
  ).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-4 transition hover:border-border sm:flex-row sm:items-start sm:gap-4">
      {/* Post Thumbnail */}
      {post.imageUrl && (
        <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-md border border-border/40 bg-muted/30 sm:h-24 sm:w-24">
          <Image
            src={post.imageUrl}
            alt="Post image"
            fill
            sizes="(max-width: 640px) 100vw, 96px"
            className="object-cover"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col justify-between space-y-3">
        <div className="space-y-2">
          {/* Top metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {getStatusBadge(post.state)}
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                {formattedDate}
              </span>
            </div>

            {/* Actions: View on Google & Delete */}
            <div className="flex items-center gap-1.5">
              {post.searchUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <a
                    href={post.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-1 h-3.5 w-3.5" />
                    {t("view_on_google")}
                  </a>
                </Button>
              )}

              <AlertDialog
                open={showDeleteDialog}
                onOpenChange={setShowDeleteDialog}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isDeleting}
                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        {t("delete_post")}
                      </>
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t("confirm_delete_title")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("confirm_delete_description")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => {
                        setShowDeleteDialog(false);
                        void onDelete(post.id);
                      }}
                    >
                      {t("confirm_delete_action")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Post summary body */}
          <p className="whitespace-pre-wrap text-sm text-foreground/90">
            {post.summary}
          </p>
        </div>

        {/* CTA Button Badge / Link if present */}
        {post.callToAction && (
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 rounded border border-border/50 bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
              <span>{t("button_label_prefix")}</span>
              <span className="font-medium text-foreground">
                {post.callToAction.actionType}
              </span>
              {post.callToAction.url && (
                <a
                  href={post.callToAction.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline flex items-center gap-0.5 ml-1"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
