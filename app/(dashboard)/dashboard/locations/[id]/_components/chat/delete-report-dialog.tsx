"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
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

interface DeleteReportDialogProps {
  /** The report waiting for confirmation; null keeps the dialog closed. */
  reportId: string | null;
  onClose: () => void;
  onDelete: (reportId: string) => Promise<void>;
}

/** Same confirmation as deleting a conversation. */
export function DeleteReportDialog({
  reportId,
  onClose,
  onDelete,
}: DeleteReportDialogProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const [isDeleting, setIsDeleting] = useState(false);

  const confirm = async (): Promise<void> => {
    if (reportId === null) return;
    setIsDeleting(true);
    try {
      await onDelete(reportId);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={reportId !== null}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete_confirm_title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("delete_confirm_desc")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isDeleting}
            onClick={(e) => {
              e.preventDefault();
              void confirm();
            }}
            variant="destructive"
          >
            {t("delete_report")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
