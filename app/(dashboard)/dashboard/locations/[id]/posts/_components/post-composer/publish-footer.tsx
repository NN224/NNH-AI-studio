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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface PublishFooterProps {
  canPublish: boolean;
  isPublishing: boolean;
  hasPostLimit: boolean;
  postsLimitReached: boolean;
  postsRemaining: number;
  postsLimit: number;
  onPublish: () => Promise<void>;
}

export function PublishFooter({
  canPublish,
  isPublishing,
  hasPostLimit,
  postsLimitReached,
  postsRemaining,
  postsLimit,
  onPublish,
}: PublishFooterProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  return (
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
  );
}
