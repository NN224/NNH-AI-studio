"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Loader2, Send } from "lucide-react";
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
} from "@/components/ui/alert-dialog";

interface PublishFooterProps {
  canPublish: boolean;
  isPublishing: boolean;
  hasPostLimit: boolean;
  postsLimitReached: boolean;
  postsRemaining: number;
  postsLimit: number;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  onPublish: () => Promise<void>;
}

export function PublishFooter({
  canPublish,
  isPublishing,
  hasPostLimit,
  postsLimitReached,
  postsRemaining,
  postsLimit,
  aiWritesRemaining,
  aiWritesLimit,
  onPublish,
}: PublishFooterProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // One muted line; a part the plan does not limit is left out.
  const parts: string[] = [];
  if (hasPostLimit) {
    parts.push(
      t("quota_posts_left", { remaining: postsRemaining, limit: postsLimit }),
    );
  }
  if (Number.isFinite(aiWritesLimit)) {
    parts.push(t("quota_ai_left", { remaining: aiWritesRemaining }));
  }
  const quotaLine = postsLimitReached
    ? t("posts_limit_reached", { limit: postsLimit })
    : parts.length > 0
      ? t("quota_line", { parts: parts.join(" · ") })
      : null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
      {quotaLine !== null ? (
        <p
          className={cn(
            "me-auto text-xs tabular-nums",
            postsLimitReached ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {quotaLine}
        </p>
      ) : null}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <Button
          disabled={!canPublish}
          className="min-w-[140px]"
          onClick={() => setShowConfirmDialog(true)}
        >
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirm_publish_title")}</AlertDialogTitle>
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
  );
}
