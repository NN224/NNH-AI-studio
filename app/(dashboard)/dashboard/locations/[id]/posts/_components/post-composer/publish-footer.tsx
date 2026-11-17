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
  postsLimitReached: boolean;
  postsLimit: number;
  /** A form problem the writer can fix (missing title, end before start). */
  validationError: string | null;
  onPublish: () => Promise<void>;
}

/** Sticky bar at the bottom of the composer: the blocking message and the one Publish button. */
export function PublishFooter({
  canPublish,
  isPublishing,
  postsLimitReached,
  postsLimit,
  validationError,
  onPublish,
}: PublishFooterProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const message = postsLimitReached
    ? t("posts_limit_reached", { limit: postsLimit })
    : validationError;

  return (
    <div className="sticky bottom-0 z-10 flex flex-col gap-3 rounded-b-xl border-t border-border/60 bg-card px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p
        role={message ? "alert" : undefined}
        className={cn(
          "min-w-0 text-xs",
          message ? "font-medium text-destructive" : "sr-only",
        )}
      >
        {message}
      </p>
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <Button
          disabled={!canPublish}
          className="min-w-[140px] sm:ms-auto"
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
