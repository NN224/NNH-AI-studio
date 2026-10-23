"use client";

import type { JSX } from "react";
import { MessageSquarePlus, Star, ShieldCheck, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UnrepliedData } from "./auto-reply-settings-helpers";

interface UnrepliedReviewsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unrepliedData: UnrepliedData | null;
  isProcessing: boolean;
  onSkip: () => void;
  onReply: () => void;
}

export function UnrepliedReviewsDialog({
  open,
  onOpenChange,
  unrepliedData,
  isProcessing,
  onSkip,
  onReply,
}: UnrepliedReviewsDialogProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-ui-2 border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-ui-12">
            <MessageSquarePlus className="w-5 h-5 text-emerald-400" />
            {t("unreplied_dialog_title")}
          </DialogTitle>
          <DialogDescription className="text-ui-7">
            {t("unreplied_dialog_description", {
              count: unrepliedData?.count ?? 0,
            })}
          </DialogDescription>
        </DialogHeader>

        {unrepliedData && (
          <div className="py-3 space-y-2">
            <div className="flex items-center justify-between p-2 rounded-lg bg-ui-3/50">
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[4, 5].map((s) => (
                    <Star
                      key={s}
                      className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400"
                    />
                  ))}
                </div>
                <span className="text-xs text-ui-8">
                  {t("positive_reviews")}
                </span>
              </div>
              <Badge
                variant="outline"
                className="border-emerald-500/30 text-emerald-400"
              >
                {unrepliedData.positiveCount}
              </Badge>
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg bg-ui-3/50">
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className="w-3.5 h-3.5 fill-red-400 text-red-400"
                    />
                  ))}
                </div>
                <span className="text-xs text-ui-8">
                  {t("negative_reviews")}
                </span>
              </div>
              <Badge
                variant="outline"
                className="border-red-500/30 text-red-400"
              >
                {unrepliedData.negativeCount}
              </Badge>
            </div>

            {unrepliedData.negativeCount > 0 && (
              <div className="flex items-center gap-1.5 mt-2 text-amber-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="text-2xs">
                  {t("negative_will_need_approval")}
                </span>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={onSkip}
            disabled={isProcessing}
            className="flex-1 border-ui-4 text-ui-8 hover:bg-ui-3"
          >
            {t("skip_unreplied")}
          </Button>
          <Button
            onClick={onReply}
            disabled={isProcessing}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-ui-12"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              t("reply_to_all")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
