"use client";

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
import { Loader2 } from "lucide-react";
import type { MediaRow } from "./types";

interface DeleteDialogProps {
  item: MediaRow | null;
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteDialog({
  item,
  isOpen,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteDialogProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="bg-ui-1 border-ui-3 text-ui-12 max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-semibold text-ui-12">
            {t("delete_confirm_title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-ui-7">
            {t("delete_confirm_desc")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel
            disabled={isDeleting}
            onClick={onClose}
            className="border-ui-3 bg-ui-2 text-ui-8 hover:bg-ui-3 hover:text-ui-12"
          >
            {t("cancel")}
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={isDeleting || !item}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            className="bg-danger-bg hover:bg-danger-bg/90 text-ui-12 font-medium gap-2"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isDeleting ? t("deleting") : t("delete_button")}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
