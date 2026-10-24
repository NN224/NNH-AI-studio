"use client";

import { Save, X, Loader2 } from "lucide-react";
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
import { useAttrTranslations } from "./use-attr-translations";

interface AttributesStickySaveBarProps {
  unsavedCount: number;
  isSaving: boolean;
  disabled?: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/**
 * The floating save bar. Flush with the bottom edge (radius 0), translucent with a blur because
 * it floats over content, no custom shadow. Its Save button is the one orange on the page.
 */
export function AttributesStickySaveBar({
  unsavedCount,
  isSaving,
  disabled = false,
  onSave,
  onDiscard,
}: AttributesStickySaveBarProps): React.JSX.Element | null {
  const t = useAttrTranslations();

  if (unsavedCount <= 0) {
    return null;
  }

  const unsavedText =
    unsavedCount === 1
      ? t("unsaved_changes", { count: unsavedCount })
      : t("unsaved_changes_plural", { count: unsavedCount });

  return (
    <div className="sticky bottom-0 z-40 w-full border-t border-border bg-ui-1/80 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3">
        <span className="text-sm font-medium text-foreground tabular-nums">
          {unsavedText}
        </span>

        <div className="ms-auto flex items-center gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
              >
                <X className="h-4 w-4" />
                <span>{t("discard")}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("discard_dialog_title")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("discard_dialog_desc")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={onDiscard}>
                  {t("confirm_discard")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            type="button"
            size="sm"
            disabled={disabled || isSaving}
            onClick={onSave}
            className="min-w-[90px]"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("saving")}</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{t("save")}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
