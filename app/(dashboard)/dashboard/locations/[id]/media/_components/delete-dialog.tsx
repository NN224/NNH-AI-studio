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
      <AlertDialogContent className="bg-zinc-950 border-zinc-800 text-white max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-semibold text-white">
            {t("delete_confirm_title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-zinc-400">
            {t("delete_confirm_desc")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel
            disabled={isDeleting}
            onClick={onClose}
            className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            {t("cancel")}
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={isDeleting || !item}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            className="bg-red-600 hover:bg-red-700 text-white font-medium gap-2"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isDeleting ? t("deleting") : t("delete_button")}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
