"use client";

import { useState } from "react";
import type { MouseEvent } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { deleteReviewReplyAction } from "@/app/actions/reviews";

interface UseReviewReplyDeleteParams {
  reviewId: string;
  onReplyDeleted?: (reviewId: string) => void;
}

export function useReviewReplyDelete({
  reviewId,
  onReplyDeleted,
}: UseReviewReplyDeleteParams): {
  isDeletingReply: boolean;
  showDeleteConfirm: boolean;
  setShowDeleteConfirm: (open: boolean) => void;
  handleDeleteReply: (e?: MouseEvent) => Promise<void>;
} {
  const t = useTranslations("review_card");
  const [isDeletingReply, setIsDeletingReply] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteReply = async (e?: MouseEvent): Promise<void> => {
    e?.preventDefault();
    setIsDeletingReply(true);
    try {
      const result = await deleteReviewReplyAction({ reviewId });
      if (result.success) {
        toast.success(t("delete_reply_success"));
        setShowDeleteConfirm(false);
        onReplyDeleted?.(reviewId);
      } else {
        toast.error(result.error ?? t("delete_reply_error"));
      }
    } catch {
      toast.error(t("delete_reply_error"));
    } finally {
      setIsDeletingReply(false);
    }
  };

  return {
    isDeletingReply,
    showDeleteConfirm,
    setShowDeleteConfirm,
    handleDeleteReply,
  };
}
